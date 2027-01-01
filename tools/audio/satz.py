"""Spricht ganze Sätze ohne Füllsilben (ADR 0005, Nachtrag 31.12.).

Je langsamer Kokoro spricht, desto öfter füllt es die Stille mit einem „äh“: vor dem ersten Laut und in den Pausen bei Satzzeichen. Bei
Tempo 0,6 hört eine Spracherkennung vor vier von fünf Sätzen eine Silbe, die nicht im Text steht, bei Tempo 1 vor keinem.

Das Modell sagt selbst, wann welcher Laut kommt: Seine zweite Ausgabe ist die Dauer jedes Lauts in Takten zu 25 ms. sherpa-onnx reicht sie
nicht weiter, darum läuft es hier direkt über onnxruntime. So steht fest, wo Stille sein muss, und was dort zu hören ist, fällt weg.
"""
import io
import re
import subprocess

import numpy as np
import onnxruntime as ort
import sherpa_onnx
import soundfile as sf

from phones import reading

RATE, BEAT = 24000, 600  # Abtastrate von Kokoro und ein Takt seiner Lautdauern (25 ms), in Samples
STEP = 120  # Der Pegel wird alle 5 ms gemessen.
RISE, FALL = np.linspace(0, 1, 5 * STEP, dtype=np.float32), np.linspace(1, 0, 10 * STEP, dtype=np.float32)  # 25 ms ein-, 50 ms ausblenden
FADE = np.linspace(1, 0, 40 * STEP, dtype=np.float32)  # 200 ms ausblenden, wenn eine Silbe zu lange nachklingt
# Hört die Spracherkennung eine Silbe zu viel, klingt oft nur die letzte leise nach. Darum bekommt jeder Versuch bis zu drei Enden: wie gesprochen,
# dann 0,1 Sekunden nach dem Anfang des letzten Lauts ausgeblendet, dann genau dort.
TAILS = (None, 0.1, 0)
# Satzzeichen, wie Kokoro sie kennt, gelesen wie in sherpa-onnx.
MARKS = {'。': '.', '，': ',', '、': ',', '！': '!', '？': '?', '：': ',', '；': ';', '…': '...', '“': '“', '”': '”', '‘': '', '’': '', '《': '', '》': ''}
SIZE = {'。': 1, '！': 1, '？': 1, '…': 3, '“': 1, '”': 1}  # so viel zählt ein Satzzeichen in pieces(), alle anderen nichts


def levels(x):
    """Der Pegel, je 5 ms ein Wert."""
    return np.abs(x[:len(x) // STEP * STEP]).reshape(-1, STEP).max(axis=1)


def quietest(peaks, first, last):
    """Mitte der leisesten 30 ms zwischen zwei Stellen (Samples) und wie laut es dort noch ist."""
    a, b = max(first // STEP, 0), min(last // STEP, len(peaks))
    loud = [peaks[i:i + 6].max() for i in range(a, max(b - 5, a + 1))]
    i = int(np.argmin(loud))
    return (a + i + 3) * STEP, loud[i]


def fluent(x):
    """Kürzt Stille mitten in einem Satzteil auf ein Fünftel, wenn sie 0,2 Sekunden oder länger dauert. Das tat bisher sherpa-onnx, darum
    klingen alle Aufnahmen so flüssig."""
    edges = np.flatnonzero(np.diff(np.concatenate([[0], np.abs(x) <= 0.01, [0]])))
    keep = np.ones(len(x), dtype=bool)
    for a, b in zip(edges[::2], edges[1::2]):
        if b - a >= 0.2 * RATE:
            keep[a + (b - a) // 10:b - (b - a) // 10] = False
    return x[keep]


def surplus(want, got):
    """Wie viele Silben zu viel oder zu wenig sind. Eine verwechselte Silbe zählt nicht, darum der Weg mit den wenigsten Änderungen: „叫月小了“
    statt „小月笑了“ sind zwei Verwechslungen. Das 儿 in 哪儿 schreibt die Spracherkennung nicht immer mit."""
    row = [(j, j) for j in range(len(got) + 1)]  # je Anfang von `got`: Änderungen bisher, davon Silben zu viel oder zu wenig
    for a in want:
        gone, last = int(a != '儿'), row
        row = [(last[0][0] + gone, last[0][1] + gone)]
        for j, b in enumerate(got):
            row.append(min((last[j][0] + (a != b), last[j][1]), (last[j + 1][0] + gone, last[j + 1][1] + gone), (row[j][0] + 1, row[j][1] + 1)))
    return row[-1][1]


def pieces(said):
    """Teilt einen Satz in die Stücke, die das Modell einzeln spricht: nach jedem Satzzeichen, wenn schon fünf Zeichen beisammen sind.

    So teilt auch sherpa-onnx. In einem Zug spricht Kokoro lange Sätze viel schneller als kurze. Nur mitten in einem Satzteil wird hier nie
    geteilt: sherpa-onnx tut das nach zwanzig Zeichen und riss dabei Wörter auseinander (观|察).
    """
    out, size, after = [[]], 0, False
    for part, ph in said:
        if size >= 5 and after and (ph or part in '“‘《'):
            out.append([])
            size = 0
        out[-1].append((part, ph))
        size += len(part) if ph else SIZE.get(part, 0)
        after = not ph and (after or part in '。，、！？：；…')
    return out


def coded(x, bitrate, frame):
    """Wie x in der App klingt: nach Opus gewandelt und zurück, Samples und Abtastrate. `frame`: Millisekunden je Paket."""
    ogg = subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'libopus', '-b:a', bitrate,
                          '-application', 'voip', '-frame_duration', str(frame), '-f', 'ogg', '-'],
                         input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
    return sf.read(io.BytesIO(ogg), dtype='float32')


class Kokoro:
    """Das Modell mit den Dauern seiner Laute und eine Spracherkennung, die nachhört."""

    def __init__(self, kokoro, asr, lex, pmap):
        self.kokoro, self.asr, self.lex, self.pmap, self.model = kokoro, asr, lex, pmap, None

    def load(self):
        """Erst im Prozess, der spricht: Die Modelle überstehen kein fork."""
        opts = ort.SessionOptions()
        opts.intra_op_num_threads = opts.inter_op_num_threads = 1
        opts.log_severity_level = 3
        self.model = ort.InferenceSession(self.kokoro + 'model.onnx', opts, providers=['CPUExecutionProvider'])
        self.inputs = [i.name for i in self.model.get_inputs()]
        self.styles = np.memmap(self.kokoro + 'voices.bin', dtype=np.float32, mode='r').reshape(-1, 510, 256)
        with open(self.kokoro + 'tokens.txt', encoding='utf8') as f:
            self.tokens = {s: int(n) for s, n in (line.rstrip('\n').rsplit(' ', 1) for line in f)}
        self.ears = sherpa_onnx.OfflineRecognizer.from_paraformer(paraformer=self.asr + 'model.int8.onnx', tokens=self.asr + 'tokens.txt', num_threads=1)

    def run(self, sid, sounds, speed):
        """Spricht diese Laute: Samples und wo jeder Laut anfängt. Eine Stelle mehr, als es Laute sind: Dort fängt das Ende an."""
        ids, style = [0, *(self.tokens[x] for x in sounds), 0], np.array(self.styles[sid, len(sounds)]).reshape(1, 256)
        x, beats = self.model.run(None, dict(zip(self.inputs, (np.array([ids], dtype=np.int64), style, np.array([speed], dtype=np.float32)))))
        return x.reshape(-1).astype(np.float32), [int(n) * BEAT for n in np.cumsum(beats.reshape(-1))[:len(sounds) + 1]]

    def heard(self, x, rate=RATE):
        """Was die Spracherkennung versteht, nur die Zeichen."""
        stream = self.ears.create_stream()
        stream.accept_waveform(16000, np.interp(np.arange(0, len(x), rate / 16000), np.arange(len(x)), x).astype(np.float32))
        self.ears.decode_stream(stream)
        return re.sub(r'[^一-鿿]', '', stream.result.text)


class Speaker(Kokoro):
    """Ganze Sätze. `played` macht aus einem Satz, was in der App davon zu hören ist (coded)."""

    played = None

    def raw(self, sid, words, speed):
        """Ein Satz, wie ihn das Modell spricht, und seine Pausen: je der Anfang des letzten Lauts davor und des ersten danach, in Samples."""
        if self.model is None:
            self.load()
        spoken, gaps, begin, last = [], [], 0, None
        for piece in pieces(reading(words, self.lex, self.pmap)):
            sounds, loud = [], []
            for part, ph in piece:
                sounds += ph or MARKS[part]
                loud += [bool(ph)] * (len(sounds) - len(loud))
            x, at = self.run(sid, sounds, speed)
            pause = True
            for sound, start in zip(loud, at):
                if sound:
                    if pause:
                        gaps.append((last, begin + start))
                    last = begin + start
                pause = not sound
            spoken.append(x)
            begin += len(x)
        return np.concatenate(spoken), [*gaps, (last, None)]

    def tidy(self, x, gaps, most, tail=None):
        """Setzt in die Pausen Stille ein. `tail`: So viele Sekunden nach dem Anfang seines letzten Lauts ist jeder Satzteil ausgeblendet.
        Das hilft, wenn die letzte Silbe leise nachklingt und sich das wie eine Silbe zu viel anhört („等他“ wie „等他哦“)."""
        peaks, parts, begin = levels(x), [], 0
        for last, first in gaps:
            # Ein Laut setzt bis zu 110 ms vor seinem Takt ein. Dort ist die leiseste Stelle, bis dahin reicht das „äh“.
            go = len(x) if first is None else quietest(peaks, first - 5 * BEAT, first - BEAT // 2)[0]
            if last is not None:
                stop = self.over(peaks, last, go)
                if first is not None and go - stop < 2 * BEAT:  # Hier spricht die Stimme durch.
                    continue
                fall = FALL
                if tail is not None:
                    stop, fall = min(stop, last + int(tail * RATE)), FADE
                y = fluent(x[begin:stop])
                y[:len(RISE)] *= RISE
                y[-len(fall):] *= fall[-len(y):]
                parts.append(y)
                if first is not None:
                    parts.append(np.zeros(min(go - stop, int(most * RATE)), dtype=np.float32))
            begin = go
        return np.concatenate(parts)

    @staticmethod
    def over(peaks, last, go):
        """Wo die letzte Silbe vor einer Pause verklungen ist. Wird es danach noch einmal lauter, ist das ein „äh“."""
        a, b = last // STEP, max(go // STEP - 6, last // STEP + 1)
        top = peaks[max(a - 60, 0):a + 20].max()
        loud = [peaks[i:i + 6].max() for i in range(a, b)]  # je 30 ms
        low = 0
        for i, x in enumerate(loud):
            if x < loud[low]:
                low = i
            if x < 0.08 * top or (loud[low] < 0.5 * top and x > 1.5 * loud[low]):
                break
            if max(loud[i:i + 20]) < 0.25 * top:  # nur noch leises Rauschen
                low = i + 10
                break
        return min((a + low + 6) * STEP, go)

    def odd(self, words, x):
        """Wie viele Silben zu viel oder zu wenig zu hören sind. Stimmt die Zahl, hört die Spracherkennung auch die fertige Aufnahme:
        Opus macht einen leisen Nachklang manchmal erst deutlich."""
        return self.miscounted(words, x) or (self.miscounted(words, *self.played(x)) if self.played else 0)

    def miscounted(self, words, x, rate=RATE):
        """Wie viele Silben die Spracherkennung zu viel oder zu wenig hört."""
        return surplus(''.join(w for w, p in words if p), self.heard(x, rate))

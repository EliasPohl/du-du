#!/usr/bin/env python3
"""Langsame Aufnahmen für „Langsam“: Kokoro spricht jeden Satz selbst langsam (ADR 0005, Nachtrag 23.12.).

Warum: Gedehnte Aufnahmen (live auf dem Handy, später vorab mit Rubber Band oder Praat) klangen für Elias nie ganz
sauber. Eine Stimme, die selbst langsam spricht, hat keine Dehn-Geräusche. Weil Kokoro einen Satz schneller
beginnt, dehnt Praat auf Wunsch nur den Anfang sanft (`slowRamp`). Langsam füllt Kokoro aber auch die Pausen, vor fast
jedem Satz war ein „äh“ zu hören. Darum spricht satz.py und setzt dort Stille ein (ADR 0005, Nachtrag 31.12.).

Je Text und Stimme eine Datei assets/audio/<stimme>/l/<text>.ogg: alle Sätze, getrennt durch je 600 ms Stille,
damit nur ein require() je Text ins Bundle kommt. Weil die Stimme anders
betont als in der normalen Aufnahme, bekommt jede langsame Aufnahme eigene Zeitmarken fürs Mitlesen
(Spracherkennung wie in make-timing.py). Dauer und Zeitmarken je Satz in slow.json.

Aufruf (aus dem Repo-Ordner; braucht Kokoro und das Zeitstempel-Modell aus fetch-models.sh, dazu praat-parselmouth
für `slowRamp`):
  python3 tools/audio/make-slow.py               # nur Neues oder Geändertes; speichert nach jedem Text
  python3 tools/audio/make-slow.py --max-min 8   # nach 8 Minuten aufhören (später weiterlaufen lassen)
  python3 tools/audio/make-slow.py --only h5-    # nur Texte, deren id so beginnt
Vier Prozesse sprechen gleichzeitig (--jobs). Neu gesprochen wird auch, wenn sich nur die Lesart geändert hat (phones.py).
Schreibt assets/audio/<stimme>/l/*.ogg, assets/audio/<stimme>/slow.json, src/lib/audio-slow.ts und
src/lib/audio-slow-ms.ts. Ob alles aktuell ist, prüft tools/check-audio.mjs.
"""
import argparse
import hashlib
import importlib.util
import json
import os
import subprocess
import sys
import tempfile
import time
from multiprocessing import get_context

import numpy as np
import soundfile as sf

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from satz import TAILS, Speaker, coded  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'audio')
CONF = json.load(open(os.path.join(os.path.dirname(__file__), 'voice.json'), encoding='utf8'))
INDEX = os.path.join(ROOT, 'src', 'lib', 'audio-slow.ts')
MS_INDEX = os.path.join(ROOT, 'src', 'lib', 'audio-slow-ms.ts')
SR = 24000
GAP_MS = 600  # wie SLOW_GAP_MS in tools/check-audio.mjs
SPEED = CONF['slowSpeed']
RAMP = CONF['slowRamp']  # [Faktor am Satzanfang, Sekunden bis Faktor 1] oder None
BITRATE = CONF['slowBitrate']
PAUSE = 0.6  # Sekunden Stille an einem Satzzeichen mitten im Satz
FRAME = {'opus': 20, 'opus-60ms': 60}[CONF['codec']]


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, os.path.join(os.path.dirname(__file__), file))
    mod = importlib.util.module_from_spec(spec)
    argv, sys.argv = sys.argv, [file]
    spec.loader.exec_module(mod)
    sys.argv = argv
    return mod


def text_key(sid, text):
    """Gleiche Regel in tools/check-audio.mjs: Format, Tempo, Dehnung, Bitrate, Abstand, Stimme und Wörter mit Pinyin."""
    words = [[[w['w'], w.get('p', '')] for w in s['words']] for s in text['sentences']]
    s = json.dumps([CONF['version'], CONF['codec'], SPEED, RAMP, BITRATE, GAP_MS, sid, text['id'], words],
                   ensure_ascii=False, separators=(',', ':'))
    return hashlib.sha1(s.encode('utf8')).hexdigest()


def pairs(s):
    return [[w['w'], w.get('p', '')] for w in s['words']]


class Slow:
    def __init__(self):
        self.ma = load('make_audio', 'make-audio.py')
        self.ma.THREADS = 1
        self.mt = load('make_timing', 'make-timing.py')
        self.eng = self.ma.Engine()
        self.voice = Speaker(self.ma.KOKORO, self.ma.WORD_ASR, self.eng.lex, self.eng.pmap)
        self.voice.played = lambda x: coded(x, BITRATE, FRAME)
        self.rec = None

    def reading(self, text):
        """Schlüssel der Lesart aller Sätze (phones.py)."""
        return hashlib.sha1(''.join(self.eng.say(pairs(s))[-1] for s in text['sentences']).encode('utf8')).hexdigest()[:10]

    def sentence(self, sid, s):
        """Spricht einen Satz langsam. Stimmt die Zahl der Silben nicht, folgen weitere Versuche. Der beste bleibt. Gibt auch zurück, wie
        viele Silben selbst darin noch zu viel oder zu wenig sind."""
        best = None
        for tempo in (1, 0.95, 1.05, 0.975, 1.025, 0.94, 1.06, 0.92, 1.08):
            raw = self.voice.raw(sid, pairs(s), float(SPEED) * tempo)
            for tail in TAILS:
                x = self.finish(raw, tail)
                off = self.voice.odd(pairs(s), x)
                if best is None or off < best[0]:
                    best = off, x
                if not off:
                    return x, 0
        return best[1], best[0]

    def finish(self, raw, tail):
        x = self.ma.level(self.voice.tidy(*raw, PAUSE, tail), SR)
        if RAMP:
            # Kokoro beginnt Sätze schneller: den Anfang sanft dehnen, dann gleitend bis Faktor 1 (Elias, 23.12.).
            # PSOLA aus der Sprachforschung (Praat über parselmouth), bei so kleinen Faktoren ohne hörbare Spuren.
            import parselmouth
            from parselmouth.praat import call
            snd = parselmouth.Sound(x.astype(np.float64), SR)
            man = call(snd, 'To Manipulation', 0.01, 75, 600)
            tier = call('Create DurationTier', 'd', 0, snd.duration)
            call(tier, 'Add point', 0.0, RAMP[0])
            call(tier, 'Add point', min(RAMP[1], snd.duration * 0.5), 1.0)
            call([man, tier], 'Replace duration tier')
            # Praat legt den Mittelwert auf null. Ohne ihn stünde die Stille daneben, und an den Rändern knackte es leise.
            x = (call(man, 'Get resynthesis (overlap-add)').values[0] + x.mean()).astype(np.float32)
        return np.concatenate([x, np.zeros(-len(x) % (SR // 1000), dtype=np.float32)])  # ganze ms: Zeiten ohne Rundung

    def timing(self, s, x):
        if self.rec is None:
            import sherpa_onnx
            asr = self.mt.ASR
            self.rec = sherpa_onnx.OfflineRecognizer.from_paraformer(
                paraformer=asr + 'model.int8.onnx', tokens=asr + 'tokens.txt', num_threads=1)
        a = np.interp(np.arange(0, len(x), SR / 16000), np.arange(len(x)), x).astype(np.float32)
        st = self.rec.create_stream()
        st.accept_waveform(16000, a)
        self.rec.decode_stream(st)
        return self.mt.encode(self.mt.word_starts(s['words'], list(st.result.tokens), list(st.result.timestamps),
                                                  len(a) / 16000))

    def text(self, vdir, sid, text):
        gap = np.zeros(SR * GAP_MS // 1000, dtype=np.float32)
        parts, ms, ts, odd = [gap], [], [], []
        for s in text['sentences']:
            x, off = self.sentence(sid, s)
            odd.append(off)
            ms.append(len(x) * 1000 // SR)
            ts.append(self.timing(s, x))
            parts += [x, gap]
        os.makedirs(os.path.join(vdir, 'l'), exist_ok=True)
        with tempfile.NamedTemporaryFile(suffix='.wav') as w:
            sf.write(w.name, np.concatenate(parts), SR)
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w.name, '-ac', '1', '-c:a', 'libopus',
                            '-b:a', BITRATE, '-application', 'voip', '-frame_duration', str(FRAME), '-map_metadata', '-1',
                            '-fflags', '+bitexact', '-flags:a', '+bitexact', os.path.join(vdir, 'l', f"{text['id']}.ogg")],
                           check=True)
        return ms, ts, odd


def save(spath, data):
    with open(spath, 'w', encoding='utf8') as f:
        json.dump({k: data[k] for k in sorted(data)}, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')


SLOW, DEADLINE = None, float('inf')


def speak(job):
    """Läuft in einem eigenen Prozess: spricht einen Text und gibt je Satz Dauer, Zeitmarken und Auffälliges zurück."""
    v, t = job
    if time.time() > DEADLINE:
        return v['id'], t, None
    return v['id'], t, SLOW.text(os.path.join(OUT, v['id']), v['sid'], t)


def write_index(texts):
    """Zwei Dateien: Dauern und Zeitmarken ohne require() (auch in Tests lesbar) und die Dateien selbst."""
    slow = {v['id']: json.load(open(os.path.join(OUT, v['id'], 'slow.json'), encoding='utf8')) for v in CONF['voices']}
    head = ['// Automatisch erzeugt von tools/audio/make-slow.py. Nicht von Hand ändern.']
    lines = head + ['// „Langsam“: je Text und Stimme eine Datei, Kokoro spricht selbst langsam (ADR 0005, Nachtrag 23.12.).',
                    '', "import type { VoiceId } from './audio-index';", '',
                    f'export const SLOW_GAP_MS = {GAP_MS};', '',
                    '/** Dauer jedes Satzes in ms, durch Komma getrennt. Start = Ende des Vorgängers + SLOW_GAP_MS. */',
                    'export const SLOW_MS: Record<VoiceId, Record<string, string>> = {']
    for v in CONF['voices']:
        lines.append(f"  {v['id']}: {{")
        lines += [f"    '{t['id']}': '{','.join(map(str, slow[v['id']][t['id']]['ms']))}'," for t in texts]
        lines.append('  },')
    lines += ['};', '',
              '/** Zeitmarken je Satz (Hundertstelsekunden ab Satzanfang, wie audio-timing.ts), Sätze durch | getrennt. */',
              'export const SLOW_TIMING: Record<VoiceId, Record<string, string>> = {']
    for v in CONF['voices']:
        lines.append(f"  {v['id']}: {{")
        lines += [f"    '{t['id']}': '{'|'.join(slow[v['id']][t['id']]['t'])}'," for t in texts]
        lines.append('  },')
    lines += ['};', '']
    open(MS_INDEX, 'w', encoding='utf8').write('\n'.join(lines))
    lines = head + ['/* eslint-disable @typescript-eslint/no-require-imports */', '',
                    "import type { VoiceId } from './audio-index';", '',
                    'export const SLOW_AUDIO: Record<VoiceId, Record<string, number>> = {']
    for v in CONF['voices']:
        lines.append(f"  {v['id']}: {{")
        lines += [f"    '{t['id']}': require('../../assets/audio/{v['id']}/l/{t['id']}.ogg')," for t in texts]
        lines.append('  },')
    lines += ['};', '']
    open(INDEX, 'w', encoding='utf8').write('\n'.join(lines))


def main():
    global SLOW, DEADLINE
    ap = argparse.ArgumentParser()
    ap.add_argument('--jobs', type=int, default=os.cpu_count(), help='so viele Prozesse sprechen gleichzeitig')
    ap.add_argument('--voice', help='nur diese Stimme (id aus voice.json)')
    ap.add_argument('--only', default='', help='nur Texte, deren id so beginnt (z. B. h5-)')
    ap.add_argument('--max-min', type=float, default=0, help='nach so vielen Minuten sauber aufhören (0 = nie)')
    args = ap.parse_args()
    if args.max_min:
        DEADLINE = time.time() + args.max_min * 60
    texts = json.load(open(os.path.join(ROOT, 'assets', 'data', 'texts.json'), encoding='utf8'))['texts']
    SLOW = Slow()
    reading = {t['id']: SLOW.reading(t) for t in texts}
    sids = {v['id']: v['sid'] for v in CONF['voices']}
    data, jobs = {}, []
    path = lambda vid, *p: os.path.join(OUT, vid, *p)  # noqa: E731
    for v in CONF['voices']:
        if args.voice and v['id'] != args.voice:
            continue
        spath = path(v['id'], 'slow.json')
        old = json.load(open(spath, encoding='utf8')) if os.path.exists(spath) else {}
        data[v['id']] = {t['id']: old[t['id']] for t in texts if t['id'] in old}  # Übriges fällt weg
        todo = [t for t in texts if old.get(t['id'], {}).get('key') != text_key(v['sid'], t)
                or old[t['id']].get('reading') != reading[t['id']] or not os.path.exists(path(v['id'], 'l', f"{t['id']}.ogg"))]
        jobs += [(v, t) for t in todo if t['id'].startswith(args.only)]
        print(f"Stimme {v['id']}: {len(texts)} Texte, {len(todo)} neu zu sprechen", flush=True)
    left = 0
    if jobs:
        # Zuerst neue und geänderte Texte (ohne sie schlägt check-audio.mjs fehl), dann die, bei denen nur die Lesart neu ist.
        # Beide Stimmen einer Geschichte nacheinander: Ein Abbruch lässt nur wenige halb fertig.
        jobs.sort(key=lambda j: (data[j[0]['id']].get(j[1]['id'], {}).get('key') == text_key(j[0]['sid'], j[1]), j[1]['id']))
        with get_context('fork').Pool(min(args.jobs, len(jobs))) as pool:
            for n, (vid, t, done) in enumerate(pool.imap_unordered(speak, jobs), 1):
                if done is None:
                    left += 1
                    continue
                data[vid][t['id']] = {'key': text_key(sids[vid], t), 'reading': reading[t['id']], 'ms': done[0], 't': done[1]}
                save(path(vid, 'slow.json'), data[vid])  # nach jedem Text: Ein abgebrochener Lauf macht dort weiter
                if any(done[2]):
                    print(f"  Stimme {vid}, {t['id']}: auffällig bleibt Satz " + ', '.join(str(i) for i, x in enumerate(done[2]) if x), flush=True)
                if n % 20 == 0:
                    print(f'  {n}/{len(jobs)}', flush=True)
    for vid, d in data.items():
        for f in os.listdir(path(vid, 'l')) if os.path.isdir(path(vid, 'l')) else []:
            if f[:-4] not in d:
                os.remove(path(vid, 'l', f))
        save(path(vid, 'slow.json'), d)
    if left:
        print(f'Zeit um, {left} Aufnahmen offen. Einfach noch einmal starten.')
        return
    try:
        write_index(texts)
        print('Fertig.')
    except KeyError as e:
        print(f'Index nicht geschrieben, Text {e} fehlt noch bei einer Stimme.')


if __name__ == '__main__':
    main()

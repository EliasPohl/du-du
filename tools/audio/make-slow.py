#!/usr/bin/env python3
"""Langsame Aufnahmen für „Langsam“: Kokoro spricht jeden Satz selbst langsam (ADR 0005, Nachtrag 23.12.).

Warum: Gedehnte Aufnahmen (live auf dem Handy, später vorab mit Rubber Band oder Praat) klangen für Elias nie ganz
sauber. Eine Stimme, die selbst langsam spricht, hat keine Dehn-Geräusche. Weil Kokoro einen Satz schneller
beginnt, dehnt Praat auf Wunsch nur den Anfang sanft (`slowRamp`).

Je Text und Stimme eine Datei assets/audio/<stimme>/l/<text>.ogg: alle Sätze, getrennt durch je 250 ms Stille
(wie die Wort-Sammeldatei, ADR 0005), damit nur ein require() je Text ins Bundle kommt. Weil die Stimme anders
betont als in der normalen Aufnahme, bekommt jede langsame Aufnahme eigene Zeitmarken fürs Mitlesen
(Spracherkennung wie in make-timing.py). Dauer und Zeitmarken je Satz in slow.json.

Aufruf (aus dem Repo-Ordner; braucht Kokoro und das Zeitstempel-Modell aus fetch-models.sh, dazu praat-parselmouth
für `slowRamp`):
  python3 tools/audio/make-slow.py               # nur Neues oder Geändertes; speichert nach jedem Text
  python3 tools/audio/make-slow.py --max-min 8   # nach 8 Minuten aufhören (später weiterlaufen lassen)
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

import numpy as np
import soundfile as sf

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'audio')
CONF = json.load(open(os.path.join(os.path.dirname(__file__), 'voice.json'), encoding='utf8'))
INDEX = os.path.join(ROOT, 'src', 'lib', 'audio-slow.ts')
MS_INDEX = os.path.join(ROOT, 'src', 'lib', 'audio-slow-ms.ts')
SR = 24000
GAP_MS = 250
SPEED = CONF['slowSpeed']
RAMP = CONF['slowRamp']  # [Faktor am Satzanfang, Sekunden bis Faktor 1] oder None
BITRATE = CONF['slowBitrate']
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


class Slow:
    def __init__(self, threads):
        self.ma = load('make_audio', 'make-audio.py')
        self.ma.THREADS = threads
        self.mt = load('make_timing', 'make-timing.py')
        self.eng = self.ma.Engine()
        import sherpa_onnx
        asr = self.mt.ASR
        self.rec = sherpa_onnx.OfflineRecognizer.from_paraformer(
            paraformer=asr + 'model.int8.onnx', tokens=asr + 'tokens.txt', num_threads=threads)

    def sentence(self, sid, s):
        x, sr, _, _ = self.eng.synth(sid, [[w['w'], w.get('p', '')] for w in s['words']], SPEED)
        assert sr == SR, sr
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
            x = call(man, 'Get resynthesis (overlap-add)').values[0].astype(np.float32)
        return np.concatenate([x, np.zeros(-len(x) % (SR // 1000), dtype=np.float32)])  # ganze ms: Zeiten ohne Rundung

    def timing(self, s, x):
        a = np.interp(np.arange(0, len(x), SR / 16000), np.arange(len(x)), x).astype(np.float32)
        st = self.rec.create_stream()
        st.accept_waveform(16000, a)
        self.rec.decode_stream(st)
        return self.mt.encode(self.mt.word_starts(s['words'], list(st.result.tokens), list(st.result.timestamps),
                                                  len(a) / 16000))

    def text(self, vdir, sid, text):
        gap = np.zeros(SR * GAP_MS // 1000, dtype=np.float32)
        parts, ms, ts = [gap], [], []
        for s in text['sentences']:
            x = self.sentence(sid, s)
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
        return ms, ts


def save(spath, data):
    with open(spath, 'w', encoding='utf8') as f:
        json.dump({k: data[k] for k in sorted(data)}, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')


def run_voice(v, texts, args, deadline, state):
    vdir = os.path.join(OUT, v['id'])
    spath = os.path.join(vdir, 'slow.json')
    old = json.load(open(spath, encoding='utf8')) if os.path.exists(spath) else {}
    data = {t['id']: old[t['id']] for t in texts if t['id'] in old}  # Übriges fällt weg
    todo = [t for t in texts if data.get(t['id'], {}).get('key') != text_key(v['sid'], t)
            or not os.path.exists(os.path.join(vdir, 'l', f"{t['id']}.ogg"))]
    print(f"Stimme {v['id']}: {len(texts)} Texte, {len(todo)} neu zu sprechen", flush=True)
    for n, t in enumerate(todo, 1):
        if time.time() > deadline:
            save(spath, data)
            print(f"Stimme {v['id']}: Zeit um, {len(todo) - n + 1} Texte offen. Einfach noch einmal starten.")
            return False
        if 'slow' not in state:
            state['slow'] = Slow(args.threads)
        ms, ts = state['slow'].text(vdir, v['sid'], t)
        data[t['id']] = {'key': text_key(v['sid'], t), 'ms': ms, 't': ts}
        save(spath, data)  # nach jedem Text: ein abgebrochener Lauf macht dort weiter
        if n % 10 == 0:
            print(f"  {v['id']} {n}/{len(todo)}", flush=True)
    ldir = os.path.join(vdir, 'l')
    for f in os.listdir(ldir) if os.path.isdir(ldir) else []:
        if f[:-4] not in data:
            os.remove(os.path.join(ldir, f))
    save(spath, data)
    return True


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
    ap = argparse.ArgumentParser()
    ap.add_argument('--threads', type=int, default=4)
    ap.add_argument('--voice', help='nur diese Stimme (id aus voice.json)')
    ap.add_argument('--max-min', type=float, default=0, help='nach so vielen Minuten sauber aufhören (0 = nie)')
    args = ap.parse_args()
    deadline = time.time() + args.max_min * 60 if args.max_min else float('inf')
    texts = json.load(open(os.path.join(ROOT, 'assets', 'data', 'texts.json'), encoding='utf8'))['texts']
    state, done = {}, True
    for v in CONF['voices']:
        if not args.voice or v['id'] == args.voice:
            done = run_voice(v, texts, args, deadline, state) and done
    if done:
        try:
            write_index(texts)
        except KeyError as e:
            print(f'Index nicht geschrieben, Text {e} fehlt noch bei einer Stimme.')


if __name__ == '__main__':
    main()

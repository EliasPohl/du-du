#!/usr/bin/env python3
"""Langsame Aufnahmen für „Langsam“: die normalen Satzaufnahmen vorab sauber gedehnt (ADR 0005, Nachtrag 18.12.).

Warum: Android dehnt beim Abspielen live (Media3/Sonic). Bei Tempo 0,7 klingt das leicht holprig. Rubber Band
(über ffmpeg) dehnt hochwertig mit gleicher Tonhöhe und Formanten; die Spracherkennung versteht es genauso gut.

Je Text und Stimme eine Datei assets/audio/<stimme>/l/<text>.ogg: alle Sätze gedehnt, getrennt durch je 250 ms Stille
(wie die Wort-Sammeldatei, ADR 0005), damit nur ein require() je Text ins Bundle kommt. Dauer je Satz in slow.json.

Aufruf (aus dem Repo-Ordner, nach make-audio.py; braucht nur ffmpeg mit Rubber Band, kein Modell):
  python3 tools/audio/make-slow.py
Schreibt assets/audio/<stimme>/l/*.ogg, assets/audio/<stimme>/slow.json, src/lib/audio-slow.ts und src/lib/audio-slow-ms.ts.
Ob alles aktuell ist, prüft tools/check-audio.mjs.
"""
import hashlib
import json
import os
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import soundfile as sf

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'audio')
CONF = json.load(open(os.path.join(os.path.dirname(__file__), 'voice.json'), encoding='utf8'))
INDEX = os.path.join(ROOT, 'src', 'lib', 'audio-slow.ts')
MS_INDEX = os.path.join(ROOT, 'src', 'lib', 'audio-slow-ms.ts')
SR = 24000
GAP_MS = 250
TEMPO = CONF['slowTempo']
BITRATE = CONF['slowBitrate']
# Sprache: weiche Übergänge, Formanten erhalten, beste Tonhöhenqualität.
FILTER = f'rubberband=tempo={TEMPO}:transients=smooth:detector=soft:formant=preserved:pitchq=quality'


def text_key(text_id, hashes):
    """Gleiche Regel in tools/check-audio.mjs: Format, Tempo, Bitrate, Abstand und Hash jeder normalen Aufnahme."""
    s = json.dumps([CONF['codec'], TEMPO, BITRATE, GAP_MS, text_id, hashes], separators=(',', ':'))
    return hashlib.sha1(s.encode('utf8')).hexdigest()


def stretch(path):
    pcm = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-af', FILTER, '-f', 'f32le', '-ac', '1',
                          '-ar', str(SR), '-'], check=True, capture_output=True).stdout
    x = np.frombuffer(pcm, dtype=np.float32)
    return np.concatenate([x, np.zeros(-len(x) % (SR // 1000), dtype=np.float32)])  # ganze ms: Zeiten ohne Rundung


def build_text(vdir, text_id, files):
    gap = np.zeros(SR * GAP_MS // 1000, dtype=np.float32)
    parts, ms = [gap], []
    for f in files:
        x = stretch(os.path.join(vdir, f))
        ms.append(len(x) * 1000 // SR)
        parts += [x, gap]
    os.makedirs(os.path.join(vdir, 'l'), exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix='.wav') as w:
        sf.write(w.name, np.concatenate(parts), SR)
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w.name, '-ac', '1', '-c:a', 'libopus',
                        '-b:a', BITRATE, '-application', 'voip', '-frame_duration', '60' if CONF['codec'] == 'opus-60ms' else '20', '-map_metadata', '-1', '-fflags', '+bitexact',
                        '-flags:a', '+bitexact', os.path.join(vdir, 'l', f'{text_id}.ogg')], check=True)
    return ms


def run_voice(v, texts, threads):
    vdir = os.path.join(OUT, v['id'])
    manifest = json.load(open(os.path.join(vdir, 'manifest.json'), encoding='utf8'))['items']
    spath = os.path.join(vdir, 'slow.json')
    old = json.load(open(spath, encoding='utf8')) if os.path.exists(spath) else {}
    new, todo = {}, []
    for t in texts:
        keys = [f"{t['id']}/{i}/n" for i in range(len(t['sentences']))]
        if any(k not in manifest for k in keys):
            sys.exit(f"Stimme {v['id']}: normale Aufnahmen fehlen für {t['id']} (erst make-audio.py)")
        key = text_key(t['id'], [manifest[k]['hash'] for k in keys])
        if old.get(t['id'], {}).get('key') == key and os.path.exists(os.path.join(vdir, 'l', f"{t['id']}.ogg")):
            new[t['id']] = old[t['id']]
        else:
            todo.append((t['id'], key, [manifest[k]['file'] for k in keys]))
    print(f"Stimme {v['id']}: {len(texts)} Texte, {len(todo)} neu zu dehnen", flush=True)
    with ThreadPoolExecutor(threads) as ex:
        for (tid, key, _), ms in zip(todo, ex.map(lambda a: build_text(vdir, a[0], a[2]), todo)):
            new[tid] = {'key': key, 'ms': ms}
    ldir = os.path.join(vdir, 'l')
    for f in os.listdir(ldir) if os.path.isdir(ldir) else []:
        if f[:-4] not in new:
            os.remove(os.path.join(ldir, f))
    with open(spath, 'w', encoding='utf8') as f:
        json.dump({k: new[k] for k in sorted(new)}, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    return new


def write_index(texts, slow):
    """Zwei Dateien: Dauern ohne require() (auch in Tests lesbar) und die Dateien selbst."""
    head = ['// Automatisch erzeugt von tools/audio/make-slow.py. Nicht von Hand ändern.']
    lines = head + ['// „Langsam“: je Text und Stimme eine vorab gedehnte Datei mit allen Sätzen (ADR 0005, Nachtrag 18.12.).', '',
                    "import type { VoiceId } from './audio-index';", '',
                    f'/** Tempo der Dehnung: Position in der langsamen Datei = Position in der normalen / {TEMPO}. */',
                    f'export const SLOW_TEMPO = {TEMPO};', f'export const SLOW_GAP_MS = {GAP_MS};', '',
                    '/** Dauer jedes Satzes in ms, durch Komma getrennt. Start = Ende des Vorgängers + SLOW_GAP_MS. */',
                    'export const SLOW_MS: Record<VoiceId, Record<string, string>> = {']
    for v in CONF['voices']:
        lines.append(f"  {v['id']}: {{")
        lines += [f"    '{t['id']}': '{','.join(map(str, slow[v['id']][t['id']]['ms']))}'," for t in texts]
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
    threads = int(sys.argv[sys.argv.index('--threads') + 1]) if '--threads' in sys.argv else 4
    texts = json.load(open(os.path.join(ROOT, 'assets', 'data', 'texts.json'), encoding='utf8'))['texts']
    slow = {v['id']: run_voice(v, texts, threads) for v in CONF['voices']}
    write_index(texts, slow)


if __name__ == '__main__':
    main()

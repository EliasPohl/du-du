#!/usr/bin/env python3
"""Zeitmarken je Wort für das Mitlesen beim Vorlesen.

Eine Spracherkennung mit Zeitstempeln (Paraformer zh 2023-09-14, sherpa-onnx) hört jede Satzaufnahme an.
Ihre Zeichen werden mit dem bekannten Text abgeglichen; fehlende Zeichen werden zwischen den Nachbarn verteilt.
Ergebnis: Startzeit jedes Wortes in Hundertstelsekunden, getrennt für normal und langsam, je Stimme.

Aufruf (aus dem Repo-Ordner, nach make-audio.py):
  bash tools/audio/fetch-models.sh        # lädt auch das Zeitstempel-Modell
  python3 tools/audio/make-timing.py      # nur neue oder geänderte Aufnahmen
Schreibt assets/audio/<stimme>/timing.json (Zwischenspeicher, nach Aufnahme-Hash) und src/lib/audio-timing.ts.
"""
import difflib, json, os, re, subprocess, sys

import numpy as np
import sherpa_onnx

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'assets/audio')
CONF = json.load(open(os.path.join(ROOT, 'tools/audio/voice.json'), encoding='utf8'))
MODELS = os.environ.get('DUDU_TTS_DIR', os.path.expanduser('~/.cache/dudu-tts'))
ASR = os.path.join(MODELS, 'sherpa-onnx-paraformer-zh-2023-09-14') + '/'
HAN = re.compile(r'[㐀-鿿]')
# Die Erkennung setzt Zeichen etwas spät an; so viel früher hervorheben (Sekunden).
LEAD = 0.06


def word_starts(words, tokens, times, duration):
    """Startzeit je Wort (Sekunden) oder None für Satzzeichen."""
    chars, owner = [], []
    for wi, w in enumerate(words):
        if not w.get('p'):
            continue
        for ch in w['w']:
            if HAN.match(ch):
                chars.append(ch)
                owner.append(wi)
    t = [None] * len(chars)
    # Ein Token kann mehrere Zeichen haben (Zahlen, lateinische Wörter): jedes Zeichen bekommt die Zeit seines Tokens.
    heard, heard_t = [], []
    for tok, x in zip(tokens, times):
        for ch in tok:
            heard.append(ch)
            heard_t.append(x)
    sm = difflib.SequenceMatcher(None, ''.join(chars), ''.join(heard), autojunk=False)
    for a, b, n in sm.get_matching_blocks():
        for k in range(n):
            t[a + k] = heard_t[b + k]
    # Lücken gleichmäßig zwischen den bekannten Nachbarn auffüllen.
    known = [(-1, 0.0)] + [(i, x) for i, x in enumerate(t) if x is not None] + [(len(t), duration)]
    for (i0, x0), (i1, x1) in zip(known, known[1:]):
        for i in range(i0 + 1, i1):
            t[i] = x0 + (x1 - x0) * (i - i0) / (i1 - i0)
    # Monoton halten.
    for i in range(1, len(t)):
        t[i] = max(t[i], t[i - 1])
    starts = [None] * len(words)
    for i, wi in enumerate(owner):
        if starts[wi] is None:
            starts[wi] = max(0.0, t[i] - LEAD)
    return starts


def encode(starts):
    return ','.join('' if s is None else str(round(s * 100)) for s in starts)


def main():
    texts = {t['id']: t for t in json.load(open(os.path.join(ROOT, 'assets/data/texts.json'), encoding='utf8'))['texts']}
    rec = None
    index = {}
    for v in CONF['voices']:
        vid = v['id']
        manifest = json.load(open(os.path.join(OUT, vid, 'manifest.json'), encoding='utf8'))['items']
        cpath = os.path.join(OUT, vid, 'timing.json')
        cache = json.load(open(cpath, encoding='utf8')) if os.path.exists(cpath) else {}
        fresh, done = {}, 0
        for key, it in sorted(manifest.items()):
            m = re.match(r'^(.+)/(\d+)/(n)$', key)
            if not m:
                continue
            tid, si, kind = m.group(1), int(m.group(2)), m.group(3)
            if tid not in texts:
                continue
            old = cache.get(key)
            if old and old['hash'] == it['hash']:
                fresh[key] = old
                continue
            if rec is None:
                rec = sherpa_onnx.OfflineRecognizer.from_paraformer(
                    paraformer=ASR + 'model.int8.onnx', tokens=ASR + 'tokens.txt', num_threads=4)
            pcm = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', os.path.join(OUT, vid, it['file']), '-f', 'f32le',
                                  '-ac', '1', '-ar', '16000', '-'], check=True, capture_output=True).stdout
            audio = np.frombuffer(pcm, dtype=np.float32)
            st = rec.create_stream()
            st.accept_waveform(16000, audio)
            rec.decode_stream(st)
            starts = word_starts(texts[tid]['sentences'][si]['words'], list(st.result.tokens), list(st.result.timestamps),
                                 len(audio) / 16000)
            fresh[key] = {'hash': it['hash'], 't': encode(starts)}
            done += 1
            if done % 100 == 0:
                print(f'  {vid} {done}', flush=True)
        with open(cpath, 'w', encoding='utf8') as f:
            json.dump(fresh, f, ensure_ascii=False, indent=0, sort_keys=True)
            f.write('\n')
        print(f'Stimme {vid}: {len(fresh)} Zeitmarken, {done} neu')
        for key, x in fresh.items():
            base = key.rsplit('/', 1)[0]
            index.setdefault(vid, {})[base] = x['t']
    lines = ['// Automatisch erzeugt von tools/audio/make-timing.py. Nicht von Hand ändern.',
             '// Startzeit jedes Wortes in Hundertstelsekunden (Position in der normalen Aufnahme), leer bei Satzzeichen.',
             '',
             "import type { VoiceId } from './audio-index';",
             '',
             'export const SENTENCE_TIMING: Record<VoiceId, Record<string, string>> = {']
    for vid in sorted(index):
        lines.append(f'  {vid}: {{')
        for base in sorted(index[vid]):
            lines.append(f"    '{base}': '{index[vid][base]}',")
        lines.append('  },')
    lines.append('};')
    with open(os.path.join(ROOT, 'src/lib/audio-timing.ts'), 'w', encoding='utf8') as f:
        f.write('\n'.join(lines) + '\n')


if __name__ == '__main__':
    sys.exit(main())

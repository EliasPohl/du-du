"""Erzeugt die Vorlese-Aufnahmen der App mit Kokoro (offline, Apache 2.0).

Aufruf (aus dem Repo-Ordner):
  tools/audio/fetch-models.sh
  python3 tools/audio/make-audio.py            # nur Neues oder Geändertes
  python3 tools/audio/make-audio.py --verify   # zusätzlich per Spracherkennung gegenprüfen
  python3 tools/audio/make-timing.py           # danach: Zeitmarken fürs Mitlesen
  python3 tools/audio/make-slow.py             # danach: vorab gedehnte Dateien für „Langsam“
  python3 tools/audio/make-audio.py --verify --only h5-   # nur neue Texte gegenprüfen
  python3 tools/audio/make-audio.py --recode-from opus,16k  # nur Format geändert: umkodieren statt neu sprechen

Ergebnis: assets/audio/<stimme>/**.ogg (Opus), assets/audio/<stimme>/manifest.json und src/lib/audio-index.ts.
Wort-Aufnahmen werden zusätzlich zu einer Sammeldatei words.ogg je Stimme zusammengefügt (sprite.json:
Start und Ende je Wort in ms). Nur die Sammeldatei kommt in die App; jede Einzeldatei wäre ein eigenes Modul
im JS-Bundle (~285 Byte, ADR 0005 Nachtrag).
Eine Stimme allein: --voice f (zwei Prozesse parallel sind etwas schneller).
Ob alles aktuell ist, prüft tools/check-audio.mjs (läuft in content:check, ohne Modelle).
"""
import argparse
import difflib
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile

import numpy as np
import sherpa_onnx
import soundfile as sf

sys.path.insert(0, os.path.dirname(__file__))
from phones import PhoneMap, load_lexicon, overrides  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
MODELS = os.environ.get('DUDU_TTS_DIR', os.path.expanduser('~/.cache/dudu-tts'))
KOKORO = os.path.join(MODELS, 'kokoro-multi-lang-v1_1') + '/'
ASR = os.path.join(MODELS, 'sherpa-onnx-paraformer-zh-int8-2025-10-07') + '/'
CONF = json.load(open(os.path.join(os.path.dirname(__file__), 'voice.json'), encoding='utf8'))
OUT = os.path.join(ROOT, 'assets', 'audio')
INDEX = os.path.join(ROOT, 'src', 'lib', 'audio-index.ts')
WORDS = os.path.join(os.path.dirname(__file__), 'words.json')
SPRITE_GAP_MS = 250  # Stille vor und nach jedem Wort: Platz für die Abfrage der Abspielposition (80 ms)


# Opus-Paketlänge je Format: Sätze seit 19.12. mit 60 ms (spart bei kleiner Bitrate Platz), Wörter unverändert 20 ms.
FRAME_MS = {'opus': 20, 'opus-60ms': 60}


def item_hash(sid, words, speed, bitrate, codec):
    s = json.dumps([CONF['version'], codec, bitrate, sid, speed, words], ensure_ascii=False,
                   separators=(',', ':'))
    return hashlib.sha1(s.encode('utf8')).hexdigest()


def items(voice):
    texts = json.load(open(os.path.join(ROOT, 'assets', 'data', 'texts.json'), encoding='utf8'))['texts']
    out = []
    for t in texts:
        for i, s in enumerate(t['sentences']):
            words = [[w['w'], w.get('p', '')] for w in s['words']]
            # Nur normales Tempo: „langsam“ spielt dieselbe Aufnahme langsamer ab (ADR 0005, Nachtrag 16.12.).
            out.append({'key': f"{t['id']}/{i}/n", 'file': f"s/{t['id']}-{i}.ogg", 'words': words, 'speed': CONF['speed'],
                        'bitrate': CONF['bitrate'], 'codec': CONF['codec']})
    # Jedes Wort der Texte und der HSK-Liste, Liste aus tools/build-texts.mjs (ADR 0005, Nachtrag 16.12. abends).
    # Zweite Lesarten haben den Schlüssel „只|zhī“, gesprochen wird nur der Teil vor dem Strich.
    for w, p in json.load(open(WORDS, encoding='utf8')):
        h = hashlib.sha1(w.encode('utf8')).hexdigest()[:10]
        out.append({'key': f'w/{w}', 'file': f'w/{h}.ogg', 'words': [[w.split('|')[0], p]], 'speed': CONF['wordSpeed'],
                    'bitrate': CONF['wordBitrate'], 'codec': CONF['wordCodec']})
    for it in out:
        it['hash'] = item_hash(voice['sid'], it['words'], it['speed'], it['bitrate'], it['codec'])
    return out


class Engine:
    def __init__(self):
        self.lex = load_lexicon(KOKORO + 'lexicon-zh.txt')
        self.pmap = PhoneMap(self.lex)
        self.cache = {}
        self.tmp = tempfile.mkdtemp(prefix='dudu-lex-')

    def tts(self, ov):
        key = json.dumps(sorted(ov.items()), ensure_ascii=False)
        if key not in self.cache:
            lexfile = KOKORO + 'lexicon-zh.txt'
            if ov:
                lexfile = os.path.join(self.tmp, f'lex{len(self.cache)}.txt')
                with open(KOKORO + 'lexicon-zh.txt', encoding='utf8') as src, open(lexfile, 'w', encoding='utf8') as dst:
                    for line in src:
                        if line.split(' ', 1)[0] not in ov:
                            dst.write(line)
                    for w, ph in ov.items():
                        dst.write(w + ' ' + ' '.join(ph) + '\n')
            m = sherpa_onnx.OfflineTtsKokoroModelConfig(
                model=KOKORO + 'model.onnx', voices=KOKORO + 'voices.bin', tokens=KOKORO + 'tokens.txt',
                data_dir=KOKORO + 'espeak-ng-data', dict_dir=KOKORO + 'dict',
                lexicon=KOKORO + 'lexicon-us-en.txt,' + lexfile)
            cfg = sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(kokoro=m, num_threads=THREADS))
            if len(self.cache) > 4:
                self.cache.pop(next(iter(self.cache)))
            self.cache[key] = sherpa_onnx.OfflineTts(cfg)
        return self.cache[key]

    def synth(self, sid, words, speed):
        """Spricht einen Satz: Samples (24 kHz, Stille vorn und hinten bis auf 80 ms gekürzt, Pegel angeglichen)."""
        txt, ov = overrides(words, self.lex, self.pmap)
        a = self.tts(ov).generate(txt, sid=sid, speed=float(speed))
        x = np.asarray(a.samples, dtype=np.float32)
        loud = np.flatnonzero(np.abs(x) > 0.01)
        pad = int(0.08 * a.sample_rate)
        if loud.size:
            x = x[max(0, loud[0] - pad):loud[-1] + pad]
        peak = float(np.max(np.abs(x))) or 1.0
        return x * (0.89 / peak), a.sample_rate, txt, ov

    def render(self, sid, words, speed, bitrate, codec, path):
        x, sr, txt, ov = self.synth(sid, words, speed)
        a = type('A', (), {'sample_rate': sr})
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with tempfile.NamedTemporaryFile(suffix='.wav') as w:
            sf.write(w.name, x, a.sample_rate)
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w.name, '-ac', '1', '-c:a', 'libopus',
                            '-b:a', bitrate, '-application', 'voip', '-frame_duration', str(FRAME_MS[codec]), '-map_metadata', '-1',
                            '-fflags', '+bitexact', '-flags:a', '+bitexact', path], check=True)
        return txt, ov


def verify(vid, entries, only=None):
    r = sherpa_onnx.OfflineRecognizer.from_paraformer(paraformer=ASR + 'model.int8.onnx', tokens=ASR + 'tokens.txt',
                                                      num_threads=4)
    def norm(s):
        return re.sub(r'[^一-鿿]', '', s)
    bad = []
    for it in entries:
        if not it['key'].endswith('/n') or (only and not it['key'].startswith(only)):
            continue
        out = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', os.path.join(OUT, vid, it['file']), '-f', 'f32le',
                              '-ac', '1', '-ar', '16000', '-'], check=True, capture_output=True).stdout
        st = r.create_stream()
        st.accept_waveform(16000, np.frombuffer(out, dtype=np.float32))
        r.decode_stream(st)
        want = norm(''.join(w for w, _ in it['words']))
        got = norm(st.result.text)
        err = 1 - difflib.SequenceMatcher(None, want, got).ratio()
        if err > 0.12:
            bad.append((it['key'], round(err, 2), want, got))
    for b in bad:
        print('PRÜFEN', vid, *b)
    print(f'Spracherkennung: {len(bad)} auffällige Sätze')


def sprite_key(words):
    s = json.dumps([CONF['wordBitrate'], SPRITE_GAP_MS, [[it['key'][2:], it['hash']] for it in words]],
                   ensure_ascii=False, separators=(',', ':'))
    return hashlib.sha1(s.encode('utf8')).hexdigest()


def build_sprite(v, entries):
    """Fügt alle Wort-Aufnahmen einer Stimme zu words.ogg zusammen (nur wenn sich etwas geändert hat)."""
    vdir = os.path.join(OUT, v['id'])
    words = [it for it in entries if it['key'].startswith('w/')]
    key = sprite_key(words)
    spath = os.path.join(vdir, 'sprite.json')
    if os.path.exists(spath) and os.path.exists(os.path.join(vdir, 'words.ogg')):
        if json.load(open(spath, encoding='utf8')).get('key') == key:
            return
    sr = 24000
    gap = np.zeros(int(SPRITE_GAP_MS * sr / 1000), dtype=np.float32)
    parts, at, pos = [gap], {}, len(gap)
    for it in words:
        pcm = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', os.path.join(vdir, it['file']), '-f', 'f32le',
                              '-ac', '1', '-ar', str(sr), '-'], check=True, capture_output=True).stdout
        x = np.frombuffer(pcm, dtype=np.float32)
        x = np.concatenate([x, np.zeros(-len(x) % (sr // 1000), dtype=np.float32)])  # ganze ms: Zeiten ohne Rundung
        at[it['key'][2:]] = [pos * 1000 // sr, (pos + len(x)) * 1000 // sr]
        parts += [x, gap]
        pos += len(x) + len(gap)
    with tempfile.NamedTemporaryFile(suffix='.wav') as w:
        sf.write(w.name, np.concatenate(parts), sr)
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w.name, '-ac', '1', '-c:a', 'libopus',
                        '-b:a', CONF['wordBitrate'], '-application', 'voip', '-map_metadata', '-1',
                        '-fflags', '+bitexact', '-flags:a', '+bitexact', os.path.join(vdir, 'words.ogg')], check=True)
    with open(spath, 'w', encoding='utf8') as f:
        json.dump({'key': key, 'file': 'words.ogg', 'at': at}, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    print(f"Stimme {v['id']}: Sammeldatei mit {len(at)} Wörtern, {pos / sr / 60:.1f} Min.")


def write_index():
    lines = ['// Automatisch erzeugt von tools/audio/make-audio.py. Nicht von Hand ändern.',
             '/* eslint-disable @typescript-eslint/no-require-imports */', '',
             'export type VoiceId = ' + ' | '.join(f"'{v['id']}'" for v in CONF['voices']) + ';',
             'export const VOICES: { id: VoiceId; label: string }[] = [',
             *[f"  {{ id: '{v['id']}', label: '{v['label']}' }}," for v in CONF['voices']], '];', '',
             'export const SENTENCE_AUDIO: Record<VoiceId, Record<string, number>> = {']
    words = []
    for v in CONF['voices']:
        entries = items(v)
        lines.append(f"  {v['id']}: {{")
        sent = {}
        for it in entries:
            if it['key'].startswith('w/'):
                continue
            tid, i, _ = it['key'].split('/')
            sent[f'{tid}/{i}'] = it['file']
        for k, f in sent.items():
            lines.append(f"    '{k}': require('../../assets/audio/{v['id']}/{f}'),")
        lines.append('  },')
        words.append((v['id'], [it for it in entries if it['key'].startswith('w/')]))
    lines += ['};', '', '/** Alle Wort-Aufnahmen einer Stimme in einer Datei (tools/audio/make-audio.py, build_sprite). */',
              'export const WORD_SPRITE: Record<VoiceId, number> = {']
    for vid, _ in words:
        lines.append(f"  {vid}: require('../../assets/audio/{vid}/words.ogg'),")
    # Wort-Zeiten kompakt (ADR 0005, Nachtrag 16.12. abends): Schlüssel einmal für alle Stimmen, je Stimme nur die Dauer
    # in ms. Start = Ende des Vorgängers + WORD_GAP_MS. Spart gegenüber [Start, Ende] je Wort etwa die Hälfte im Bundle.
    keys = [it['key'][2:] for it in words[0][1]]
    lines += ['};', '', f'export const WORD_GAP_MS = {SPRITE_GAP_MS};', '',
              '/** Wörter in der Reihenfolge der Sammeldatei, getrennt durch Leerzeichen. */',
              f"export const WORD_KEYS = '{' '.join(keys)}';", '',
              '/** Dauer jedes Worts in ms, gleiche Reihenfolge wie WORD_KEYS. */',
              'export const WORD_MS: Record<VoiceId, number[]> = {']
    for vid, ws in words:
        assert [it['key'][2:] for it in ws] == keys
        at = json.load(open(os.path.join(OUT, vid, 'sprite.json'), encoding='utf8'))['at']
        if any(k not in at for k in keys):
            print(f'audio-index.ts nicht geschrieben: Stimme {vid} ist noch nicht aktuell (make-audio.py --voice {vid}).')
            return
        pos = SPRITE_GAP_MS
        for k in keys:
            assert at[k][0] == pos, (vid, k)
            pos = at[k][1] + SPRITE_GAP_MS
        lines.append(f"  {vid}: [{','.join(str(at[k][1] - at[k][0]) for k in keys)}],")
    lines += ['};', '']
    open(INDEX, 'w', encoding='utf8').write('\n'.join(lines))


def recode(v, vdir, todo, old, args):
    """Nur das Format hat sich geändert (--recode-from codec,bitrate): vorhandene Aufnahme umkodieren statt neu sprechen.

    Sicher, weil der alte Hash mit dem alten Format nachgerechnet wird: Hat sich der Text geändert, passt er nicht, und das
    Stück wird normal neu erzeugt. Zeitmarken (Positionen in der Datei) bleiben gültig und ziehen mit (ADR 0005, 19.12.).
    """
    codec, bitrate = args.recode_from.split(',')
    tpath = os.path.join(vdir, 'timing.json')
    timing = json.load(open(tpath, encoding='utf8')) if os.path.exists(tpath) else {}
    rest, jobs = [], []
    for it in todo:
        o = old.get(it['key'], {})
        path = os.path.join(vdir, it['file'])
        if (o.get('file') == it['file'] and os.path.exists(path)
                and o.get('hash') == item_hash(v['sid'], it['words'], it['speed'], bitrate, codec)):
            jobs.append((it, path))
        else:
            rest.append(it)

    def one(job):
        it, path = job
        tmp = path + '.tmp.ogg'
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', path, '-ac', '1', '-c:a', 'libopus', '-b:a', it['bitrate'],
                        '-application', 'voip', '-frame_duration', str(FRAME_MS[it['codec']]), '-map_metadata', '-1',
                        '-fflags', '+bitexact', '-flags:a', '+bitexact', tmp], check=True)
        os.replace(tmp, path)

    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(THREADS) as ex:
        list(ex.map(one, jobs))
    for it, _ in jobs:
        t = timing.get(it['key'])
        if t and t['hash'] == old[it['key']]['hash']:
            t['hash'] = it['hash']
    if jobs and timing:
        with open(tpath, 'w', encoding='utf8') as f:
            json.dump(timing, f, ensure_ascii=False, indent=0, sort_keys=True)
            f.write('\n')
    print(f"Stimme {v['id']}: {len(jobs)} Aufnahmen umkodiert", flush=True)
    return rest


def run_voice(v, args):
    vdir = os.path.join(OUT, v['id'])
    mpath = os.path.join(vdir, 'manifest.json')
    old = json.load(open(mpath, encoding='utf8'))['items'] if os.path.exists(mpath) else {}
    entries = items(v)
    todo = [it for it in entries if args.all or old.get(it['key'], {}).get('hash') != it['hash']
            or not os.path.exists(os.path.join(vdir, it['file']))]
    if args.recode_from:
        todo = recode(v, vdir, todo, old, args)
    print(f"Stimme {v['id']} ({v['label']}): {len(entries)} Aufnahmen, {len(todo)} neu zu erzeugen", flush=True)
    eng = Engine() if todo else None
    forced = {}
    for n, it in enumerate(todo, 1):
        _, ov = eng.render(v['sid'], it['words'], it['speed'], it['bitrate'], it['codec'], os.path.join(vdir, it['file']))
        if ov:
            forced[it['key']] = ov
        if n % 50 == 0:
            print(f"  {v['id']} {n}/{len(todo)}", flush=True)
    keep = {it['file'] for it in entries}
    for sub in ('s', 'w'):
        d = os.path.join(vdir, sub)
        for f in (os.listdir(d) if os.path.isdir(d) else []):
            if f'{sub}/{f}' not in keep:
                os.remove(os.path.join(d, f))
    os.makedirs(vdir, exist_ok=True)
    with open(mpath, 'w', encoding='utf8') as f:
        json.dump({'sid': v['sid'], 'items': {it['key']: {'hash': it['hash'], 'file': it['file']} for it in entries}},
                  f, ensure_ascii=False, indent=1)
        f.write('\n')
    build_sprite(v, entries)
    for k, ov in forced.items():
        print('Lesart erzwungen', v['id'], k, {w: ' '.join(p) for w, p in ov.items()})
    if args.verify:
        verify(v['id'], entries, args.only)


def main():
    global THREADS
    ap = argparse.ArgumentParser()
    ap.add_argument('--verify', action='store_true')
    ap.add_argument('--only', help='Gegenprüfung nur für Texte, deren id so beginnt (z. B. h5-)')
    ap.add_argument('--all', action='store_true', help='alles neu erzeugen')
    ap.add_argument('--voice', help='nur diese Stimme (id aus voice.json)')
    ap.add_argument('--recode-from', help='altes Format „codec,bitrate“: nur umkodieren, was sich sonst nicht geändert hat')
    ap.add_argument('--threads', type=int, default=4)
    args = ap.parse_args()
    THREADS = args.threads
    ids = {v['id'] for v in CONF['voices']}
    for f in os.listdir(OUT) if os.path.isdir(OUT) else []:  # Reste alter Formate und Stimmen
        p = os.path.join(OUT, f)
        if f not in ids and not args.voice:
            subprocess.run(['rm', '-rf', p], check=True)
    for v in CONF['voices']:
        if not args.voice or v['id'] == args.voice:
            run_voice(v, args)
    write_index()


THREADS = 4

if __name__ == '__main__':
    main()

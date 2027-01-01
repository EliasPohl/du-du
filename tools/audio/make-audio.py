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
Vier Prozesse sprechen gleichzeitig (--jobs), eine Stimme allein: --voice f. Ein abgebrochener Lauf macht dort weiter.
Neu gesprochen wird, was sich im Text oder in der Lesart geändert hat (phones.py). Die Lesart steht als `reading` im manifest.
Ob alles zum Text passt, prüft tools/check-audio.mjs (läuft in content:check, ohne Modelle).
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
from collections import ChainMap
from concurrent.futures import ThreadPoolExecutor
from multiprocessing import get_context

import numpy as np
import sherpa_onnx
import soundfile as sf

sys.path.insert(0, os.path.dirname(__file__))
from phones import PhoneMap, heard, load_lexicon, reading, reading_key, runs  # noqa: E402
from wort import RATE, SLOW, NoPause, WordSpeaker  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
MODELS = os.environ.get('DUDU_TTS_DIR', os.path.expanduser('~/.cache/dudu-tts'))
KOKORO = os.path.join(MODELS, 'kokoro-multi-lang-v1_1') + '/'
ASR = os.path.join(MODELS, 'sherpa-onnx-paraformer-zh-int8-2025-10-07') + '/'
WORD_ASR = os.path.join(MODELS, 'sherpa-onnx-paraformer-zh-2023-09-14') + '/'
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


def said(it):
    """Was die Stimme spricht. Ein einzelnes Wort steht mitten in einem Satz und wird danach herausgeschnitten (wort.py)."""
    before, after = it.get('within', ([], []))
    return before + it['words'] + after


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
        out.append({'key': f'w/{w}', 'file': f'w/{h}.ogg', 'words': [[w.split('|')[0], p]], 'within': CONF['wordWithin'],
                    'speed': CONF['wordSpeed'], 'bitrate': CONF['wordBitrate'], 'codec': CONF['wordCodec']})
    for it in out:
        it['hash'] = item_hash(voice['sid'], said(it), it['speed'], it['bitrate'], it['codec'])
    return out


def level(x, sr):
    """Stille vorn und hinten bis auf 80 ms gekürzt, Pegel angeglichen."""
    loud = np.flatnonzero(np.abs(x) > 0.01)
    pad = int(0.08 * sr)
    if loud.size:
        x = x[max(0, loud[0] - pad):loud[-1] + pad]
    peak = float(np.max(np.abs(x))) or 1.0
    return x * (0.89 / peak)


class Engine:
    """Kokoro mit eigenen Wörterbüchern: Für jedes Satzstück steht darin genau, was gesprochen wird (phones.py)."""

    def __init__(self):
        self.lex = load_lexicon(KOKORO + 'lexicon-zh.txt')
        self.pmap = PhoneMap(self.lex)
        self.words = WordSpeaker(KOKORO, WORD_ASR, [CONF['wordWithin'], *CONF['wordInstead']], self.lex, self.pmap)
        self.tmp = tempfile.mkdtemp(prefix='dudu-lex-')
        self.said = {}  # Satz -> (Text, Einträge, Laute, Schlüssel der Lesart)
        self.books = []  # Wörterbücher: Satzstück -> Laute
        self.book_of = {}  # Satz -> Nummer des Wörterbuchs
        self.loaded = {}

    def say(self, words):
        k = json.dumps(words, ensure_ascii=False)
        if k not in self.said:
            said = reading(words, self.lex, self.pmap)
            self.said[k] = (''.join(t for t, _ in said), runs(said), [x for _, ph in said for x in ph or []], reading_key(said))
        return k, *self.said[k]

    def plan(self, sentences):
        """Verteilt Sätze auf möglichst wenige Wörterbücher, denn jedes kostet einmal Laden (knapp 2 s je Prozess)."""
        new = {k: (txt, entries, want) for k, txt, entries, want, _ in map(self.say, sentences) if k not in self.book_of}
        first = len(self.books)
        for k, (_, entries, _) in new.items():
            n = next((n for n in range(first, len(self.books)) if all(self.books[n].get(t, ph) == ph for t, ph in entries)), len(self.books))
            if n == len(self.books):
                self.books.append({})
            self.books[n].update(entries)
            self.book_of[k] = n
        # Gegenprobe: Liest sherpa-onnx jeden Satz so, wie er gemeint ist? Sonst bekommt er ein Wörterbuch für sich.
        for k, (txt, entries, want) in new.items():
            if heard(txt, ChainMap(self.books[self.book_of[k]], self.lex)) != want:
                self.book_of[k] = len(self.books)
                self.books.append(dict(entries))
                assert heard(txt, ChainMap(self.books[-1], self.lex)) == want, txt

    def tts(self, n):
        if n not in self.loaded:
            lexfile = os.path.join(self.tmp, f'{os.getpid()}-{n}.txt')
            with open(KOKORO + 'lexicon-zh.txt', encoding='utf8') as src, open(lexfile, 'w', encoding='utf8') as dst:
                dst.writelines(line for line in src if line.split(' ', 1)[0] not in self.books[n])
                dst.writelines(f"{t} {' '.join(ph)}\n" for t, ph in self.books[n].items())
            m = sherpa_onnx.OfflineTtsKokoroModelConfig(
                model=KOKORO + 'model.onnx', voices=KOKORO + 'voices.bin', tokens=KOKORO + 'tokens.txt',
                data_dir=KOKORO + 'espeak-ng-data', dict_dir=KOKORO + 'dict',
                lexicon=KOKORO + 'lexicon-us-en.txt,' + lexfile)
            if len(self.loaded) > 1:
                self.loaded.pop(next(iter(self.loaded)))
            self.loaded[n] = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(
                model=sherpa_onnx.OfflineTtsModelConfig(kokoro=m, num_threads=THREADS)))
            os.remove(lexfile)
        return self.loaded[n]

    def synth(self, sid, words, speed):
        """Spricht einen Satz: Samples (24 kHz, Stille vorn und hinten bis auf 80 ms gekürzt, Pegel angeglichen)."""
        k, txt, *_ = self.say(words)
        if k not in self.book_of:
            self.plan([words])
        a = self.tts(self.book_of[k]).generate(txt, sid=sid, speed=float(speed))
        return level(np.asarray(a.samples, dtype=np.float32), a.sample_rate), a.sample_rate


def write(x, sr, bitrate, codec, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix='.wav') as w:
        sf.write(w.name, x, sr)
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w.name, '-ac', '1', '-c:a', 'libopus',
                        '-b:a', bitrate, '-application', 'voip', '-frame_duration', str(FRAME_MS[codec]), '-map_metadata', '-1',
                        '-fflags', '+bitexact', '-flags:a', '+bitexact', path], check=True)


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


def build_sprite(v, entries, spoken):
    """Fügt alle Wort-Aufnahmen einer Stimme zu words.ogg zusammen (nur wenn sich etwas geändert hat oder neu gesprochen wurde)."""
    vdir = os.path.join(OUT, v['id'])
    words = [it for it in entries if it['key'].startswith('w/')]
    key = sprite_key(words)
    spath = os.path.join(vdir, 'sprite.json')
    if not spoken and os.path.exists(spath) and os.path.exists(os.path.join(vdir, 'words.ogg')):
        if json.load(open(spath, encoding='utf8')).get('key') == key:
            return
    sr = 24000
    gap = np.zeros(int(SPRITE_GAP_MS * sr / 1000), dtype=np.float32)
    parts, at, pos = [gap], {}, len(gap)

    def decode(it):
        return subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', os.path.join(vdir, it['file']), '-f', 'f32le',
                               '-ac', '1', '-ar', str(sr), '-'], check=True, capture_output=True).stdout
    with ThreadPoolExecutor(os.cpu_count()) as pool:
        decoded = list(pool.map(decode, words))
    for it, pcm in zip(words, decoded):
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
        if (o.get('file') == it['file'] and os.path.exists(path) and o.get('reading') == it['reading']
                and o.get('hash') == item_hash(v['sid'], said(it), it['speed'], bitrate, codec)):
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


ENGINE = None
# Eine Silbe im ersten Ton steigt beim Mann im üblichen Satz am Ende an. In diesem hier (`levelIn` in voice.json) bleibt sie eben.
LEVEL, LEVEL_IN = re.compile('[^ ]*[āēīōūǖ][^ ]*'), {v['id']: v['levelIn'] for v in CONF['voices'] if 'levelIn' in v}


def speak(job):
    """Läuft in einem eigenen Prozess: spricht eine Aufnahme und meldet, welche fertig ist.

    Fehlt um ein Wort die Pause oder stimmt die Zahl der Silben nicht, folgen weitere Versuche in leicht anderem Tempo und danach in anderen
    Sätzen, der beste bleibt."""
    vid, sid, it = job
    path, best = os.path.join(OUT, vid, it['file']), None
    if 'within' not in it:
        write(*ENGINE.synth(sid, it['words'], it['speed']), it['bitrate'], it['codec'], path)
        return vid, it['key']
    tries = (1, 0.95, 1.05, 0.97, 1.03, 0.92, 1.08, 0.985, 1.015)
    first = LEVEL_IN.get(vid, 0) if LEVEL.fullmatch(it['words'][0][1]) else 0
    others = [n for n in range(len(ENGINE.words.frames)) if n != first]
    # Die langsamsten nur, wenn es sonst nie eine Pause gab.
    for tempo, frame in [(t, first) for t in (*tries, *SLOW)] + [(t, n) for n in others for t in tries]:
        if best is not None and tempo in SLOW:
            continue
        try:
            x, extra = ENGINE.words.speak(sid, it['words'], float(it['speed']) * tempo, frame)
        except NoPause:
            continue
        if best is None or extra < best:
            write(level(x, RATE), RATE, it['bitrate'], it['codec'], path)
            best = extra
        if not extra:
            break
    if best is None:
        raise RuntimeError(f"Keine Pause zum Schneiden bei {it['key']}, Stimme {vid}")
    return vid, it['key']


class Voice:
    """Aufnahmen einer Stimme: was es gibt, was fehlt, und das manifest dazu."""

    def __init__(self, v, args):
        self.v, self.dir = v, os.path.join(OUT, v['id'])
        self.path, self.tpath = os.path.join(self.dir, 'manifest.json'), os.path.join(self.dir, 'timing.json')
        self.old = json.load(open(self.path, encoding='utf8'))['items'] if os.path.exists(self.path) else {}
        self.timing = json.load(open(self.tpath, encoding='utf8')) if os.path.exists(self.tpath) else {}
        self.entries = items(v)
        for it in self.entries:
            it['reading'] = reading_key(ENGINE.words.sounds(it['words'])) if 'within' in it else ENGINE.say(it['words'])[-1]
        todo = [it for it in self.entries if args.all or not os.path.exists(os.path.join(self.dir, it['file']))
                or any(self.old.get(it['key'], {}).get(k) != it[k] for k in ('hash', 'reading'))]
        if args.recode_from:
            todo = recode(v, self.dir, todo, self.old, args)
            self.timing = json.load(open(self.tpath, encoding='utf8')) if os.path.exists(self.tpath) else {}
        self.todo = {it['key']: it for it in todo}
        self.spoken = set()
        print(f"Stimme {v['id']} ({v['label']}): {len(self.entries)} Aufnahmen, {len(todo)} neu zu erzeugen", flush=True)

    def done(self, key):
        self.spoken.add(key)
        self.timing.pop(key, None)  # Zeitmarken gelten nur für die alte Aufnahme

    def save(self):
        os.makedirs(self.dir, exist_ok=True)
        ready = {it['key']: {k: it[k] for k in ('hash', 'file', 'reading')} for it in self.entries
                 if it['key'] not in self.todo or it['key'] in self.spoken}
        data = {it['key']: ready.get(it['key']) or self.old.get(it['key']) for it in self.entries}
        with open(self.path, 'w', encoding='utf8') as f:
            json.dump({'sid': self.v['sid'], 'items': {k: x for k, x in data.items() if x}}, f, ensure_ascii=False, indent=1)
            f.write('\n')
        with open(self.tpath, 'w', encoding='utf8') as f:
            json.dump(self.timing, f, ensure_ascii=False, indent=0, sort_keys=True)
            f.write('\n')

    def finish(self, args):
        self.save()
        keep = {it['file'] for it in self.entries}
        for sub in ('s', 'w'):
            d = os.path.join(self.dir, sub)
            for f in (os.listdir(d) if os.path.isdir(d) else []):
                if f'{sub}/{f}' not in keep:
                    os.remove(os.path.join(d, f))
        words = {k for k in self.todo if k.startswith('w/')}
        if words <= self.spoken:  # sonst fehlen noch Wörter (--only): Die Sammeldatei entsteht im nächsten vollen Lauf.
            build_sprite(self.v, self.entries, bool(words))
        if args.verify:
            verify(self.v['id'], self.entries, args.only)


def main():
    global THREADS, ENGINE
    ap = argparse.ArgumentParser()
    ap.add_argument('--verify', action='store_true')
    ap.add_argument('--only', help='nur Texte, deren id so beginnt (z. B. h5-): sprechen und gegenprüfen')
    ap.add_argument('--all', action='store_true', help='alles neu erzeugen')
    ap.add_argument('--voice', help='nur diese Stimme (id aus voice.json)')
    ap.add_argument('--recode-from', help='altes Format „codec,bitrate“: nur umkodieren, was sich sonst nicht geändert hat')
    ap.add_argument('--jobs', type=int, default=os.cpu_count(), help='so viele Prozesse sprechen gleichzeitig')
    args = ap.parse_args()
    ids = {v['id'] for v in CONF['voices']}
    for f in os.listdir(OUT) if os.path.isdir(OUT) else []:  # Reste alter Formate und Stimmen
        p = os.path.join(OUT, f)
        if f not in ids and not args.voice:
            subprocess.run(['rm', '-rf', p], check=True)
    ENGINE = Engine()
    voices = {v['id']: Voice(v, args) for v in CONF['voices'] if not args.voice or v['id'] == args.voice}
    jobs = [(vid, voice.v['sid'], it) for vid, voice in voices.items() for it in voice.todo.values()
            if not args.only or it['key'].startswith(args.only)]
    if jobs:
        # Mehrere Prozesse mit je einem Faden sprechen etwa ein Drittel mehr als einer mit allen.
        THREADS = 1
        ENGINE.plan([it['words'] for _, _, it in jobs if 'within' not in it])
        jobs.sort(key=lambda j: ENGINE.book_of.get(json.dumps(j[2]['words'], ensure_ascii=False), 0))  # Wörter brauchen keins
        with get_context('fork').Pool(min(args.jobs, len(jobs))) as pool:
            for n, (vid, key) in enumerate(pool.imap_unordered(speak, jobs), 1):
                voices[vid].done(key)
                if n % 100 == 0:
                    for voice in voices.values():
                        voice.save()
                    print(f'  {n}/{len(jobs)}', flush=True)
        THREADS = 4
    for voice in voices.values():
        voice.finish(args)
    write_index()


THREADS = 4

if __name__ == '__main__':
    main()

"""Pinyin in die Lautschrift von Kokoro umsetzen.

Kokoro (über sherpa-onnx) liest Chinesisch mit einem Wörterbuch (lexicon-zh.txt, Zhuyin mit eigenen Zeichen für
zusammengesetzte Auslaute). Es wählt bei Zeichen mit mehreren Lesarten (种, 长, 行, 只, 地 …) manchmal eine andere als
unser Pinyin, und Wörter, die darin fehlen, liest es Zeichen für Zeichen mit vollem Ton (妈妈 als mā mā, 一年 als
yī nián). Dieses Modul legt darum für jeden Satz selbst fest, was gesprochen wird: genau unser Pinyin.
Tests: python3 -m unittest discover -s tools/audio
"""
import collections
import hashlib
import re

from pypinyin import Style, pinyin
from pypinyin.contrib.tone_convert import to_tone3
from pypinyin.style.bopomofo import BopomofoConverter

INITIALS = set('ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙ')


def load_lexicon(path):
    lex = {}
    with open(path, encoding='utf8') as f:
        for line in f:
            p = line.split()
            if p and p[0] not in lex:
                lex[p[0]] = p[1:]
    return lex


def syllables(phones):
    out, cur = [], []
    for x in phones:
        if x.isdigit():
            out.append((tuple(cur), int(x)))
            cur = []
        else:
            cur.append(x)
    return out


def _group(i):
    if not i:
        return 'none'
    if i in 'ㄗㄘㄙ':
        return 'zcs'
    if i in 'ㄓㄔㄕㄖ':
        return 'zh'
    return 'other'


def _split(b):
    b = ''.join(c for c in b if c not in 'ˊˇˋ˙')
    if b and b[0] in INITIALS:
        return b[0], b[1:]
    return '', b


class PhoneMap:
    """Lernt aus dem Wörterbuch, wie Kokoro jeden Auslaut schreibt (Mehrheit über alle Einzelzeichen)."""

    def __init__(self, lex):
        fin = collections.defaultdict(collections.Counter)
        for w, ph in lex.items():
            if len(w) != 1 or sum(x.isdigit() for x in ph) != 1:
                continue
            rs = pinyin(w, style=Style.BOPOMOFO, heteronym=True)[0]
            if len(rs) != 1:
                continue
            i, f = _split(rs[0])
            toks = ph[:-1]
            if i:
                if toks[0] != i:
                    continue
                toks = toks[1:]
            fin[(f, _group(i))][tuple(toks)] += 1
        self.finals = {k: v.most_common(1)[0][0] for k, v in fin.items()}
        self.conv = BopomofoConverter()
        self.cache = {}

    def syl(self, base):
        if base not in self.cache:
            i, f = _split(self.conv.to_bopomofo(base + '1'))
            key = (f, _group(i))
            self.cache[base] = None if key not in self.finals else tuple(([i] if i else []) + list(self.finals[key]))
        return self.cache[base]


def our_readings(words, pmap):
    """words: [(hanzi, pinyin)] -> (Text, je Zeichen (Laute, Ton) oder None, je Wort (Anfang, Ende, ist Erhua))."""
    chars, rd, bounds = [], [], []
    for w, p in words:
        a = len(chars)
        chars += w
        ps = (p or '').lower().split()
        erhua = len(ps) == len(w) and len(w) > 1 and ps[-1] == 'r'  # 玩儿 „wán r“: 儿 ist keine eigene Silbe
        syl = []
        for s in ps[:-1] if erhua else ps:
            t3 = to_tone3(s, neutral_tone_with_five=True).replace('ü', 'v')
            sound = pmap.syl(re.sub(r'\d', '', t3))
            syl.append(sound and [sound, int(t3[-1]) if t3[-1].isdigit() else 5])
        if len(ps) != len(w):
            syl = [None] * len(w)
        elif erhua:
            syl.append(None)
        rd += syl
        bounds.append((a, len(chars), erhua))
    # Zwei dritte Töne: Der erste steigt (你好 ní hǎo). Zuerst im Wort, dann von hinten über die Wortgrenzen (我也很好 wó yě hén hǎo).
    # Ohne Hilfe trifft Kokoro das in etwa jedem achten Fall nicht.
    def rises(i, j):
        return rd[i] and rd[j] and rd[i][1] == 3 and rd[j][1] == 3
    for a, b, _ in bounds:
        for i in range(a, b - 1):
            if rises(i, i + 1):
                rd[i][1] = 2
    for (a, b, erhua), (c, _, _) in list(zip(bounds, bounds[1:]))[::-1]:
        last = b - 2 if erhua else b - 1
        if rises(last, c):
            rd[last][1] = 2
    return ''.join(chars), [r and (r[0], r[1]) for r in rd], bounds


LONGEST = 10  # so viele Zeichen sucht sherpa-onnx höchstens als ein Wort (PhraseMatcher)
# Hier darf die Stimme im Satz leichter sprechen, als die Lautschrift zeigt: 个 (一个 yí ge) und 来, 去 nach einem Verb (起来, 下去).
LIGHT = set('个来去')


def split_like_sherpa(txt, words):
    """Zerlegt wie sherpa-onnx: von links immer das längste Wort aus dem Wörterbuch."""
    out, i = [], 0
    while i < len(txt):
        n = next((n for n in range(min(LONGEST, len(txt) - i), 1, -1) if txt[i:i + n] in words), 1)
        out.append((i, i + n))
        i += n
    return out


def reading(words, lex, pmap, light=LIGHT):
    """Was die Stimme spricht: [(Zeichen, Laute)]. Laute None heißt: kein Chinesisch, das macht sherpa-onnx.

    Es gilt unser Pinyin. Aus Kokoros Wörterbuch kommen nur Zeichen ohne Pinyin und die leichten Silben in LIGHT.
    Meist steht jedes Zeichen für sich. Erhua bleibt zusammen: Kokoro schreibt es als R vor dem Ton (玩儿 wánr).
    """
    txt, rd, bounds = our_readings(words, pmap)
    out = [None] * len(txt)
    for a, b in split_like_sherpa(txt, lex):
        had = syllables(lex.get(txt[a:b], []))
        for i in range(a, b):
            kokoro = had[i - a] if len(had) == b - a else None
            soft = kokoro and kokoro[1] == 5 and txt[i] in light and txt[a:b] != '过去'  # 过去 „Vergangenheit“ ist nie leicht
            said = kokoro if soft and rd[i] and rd[i][0] == kokoro[0] else rd[i] or kokoro
            out[i] = (txt[i], said and [*said[0], str(said[1])])
    for a, b, erhua in bounds[::-1]:
        if erhua and out[b - 2][1]:
            ph = out[b - 2][1]
            out[b - 2:b] = [(txt[b - 2:b], [*ph[:-1], 'R', ph[-1]])]
    return out


def runs(said):
    """Einträge fürs Wörterbuch: höchstens LONGEST Zeichen am Stück, Satzzeichen trennen. Der Klang ist derselbe wie einzeln."""
    out, text, phones = [], '', []
    for part, ph in [*said, ('', None)]:
        if text and (ph is None or len(text) + len(part) > LONGEST):
            out.append((text, phones))
            text, phones = '', []
        if ph is not None:
            text, phones = text + part, phones + ph
    return out


def heard(txt, words):
    """Gegenprobe: welche Laute sherpa-onnx mit diesem Wörterbuch liest."""
    return [x for a, b in split_like_sherpa(txt, words) for x in words.get(txt[a:b], [])]


def reading_key(said):
    """Kurzer Schlüssel der Lesart. Er steht bei jeder Aufnahme: Ändert sich die Lesart, wird sie neu gesprochen."""
    s = ' '.join(' '.join(ph) if ph else part for part, ph in said)
    return hashlib.sha1(s.encode('utf8')).hexdigest()[:10]

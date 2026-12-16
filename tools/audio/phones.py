"""Pinyin in die Lautschrift von Kokoro umsetzen und Abweichungen finden.

Kokoro liest Chinesisch über ein Wörterbuch (lexicon-zh.txt, Zhuyin mit eigenen Zeichen für
zusammengesetzte Auslaute). Bei Zeichen mit mehreren Lesarten (种, 长, 行, 只, 地 …) wählt es manchmal
eine andere als unser Pinyin. Dieses Modul findet solche Stellen und erzeugt Einträge, die unsere
Lesart erzwingen.
"""
import collections
import re

from pypinyin import Style, pinyin
from pypinyin.contrib.tone_convert import to_tone3
from pypinyin.style.bopomofo import BopomofoConverter

INITIALS = set('ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙ')
# Bei diesen Zeichen ist der neutrale Ton bedeutungstragend, Abweichungen zählen.
TONE_MATTERS = set('地得了着的')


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
    """words: [(hanzi, pinyin)] -> (Text, Liste je Zeichen: (phones, ton) oder None, Wortgrenzen)."""
    chars, rd, bounds = [], [], []
    for w, p in words:
        bounds.append((len(chars), len(chars) + len(w), w))
        ps = (p or '').lower().split()
        w2 = w
        if ps and len(ps) == len(w) - 1 and w.endswith('儿') and ps[-1].endswith('r'):
            ps[-1] = ps[-1][:-1]
            w2 = w[:-1]
        if not ps or len(ps) != len(w2):
            for c in w:
                chars.append(c)
                rd.append(None)
            continue
        tones = []
        for s in ps:
            t3 = to_tone3(s, neutral_tone_with_five=True).replace('ü', 'v')
            base = re.sub(r'\d', '', t3)
            tones.append([base, int(t3[-1]) if t3[-1].isdigit() else 5])
        for i in range(len(tones) - 1):  # Dritter-Ton-Sandhi im Wort, wie im Wörterbuch
            if tones[i][1] == 3 and tones[i + 1][1] == 3:
                tones[i][1] = 2
        for c, (b, t) in zip(w2, tones):
            ph = None if b == 'r' else pmap.syl(b)
            chars.append(c)
            rd.append(None if ph is None else (ph, t))
        if w2 != w:
            chars.append('儿')
            rd.append(None)
    return ''.join(chars), rd, bounds


def overrides(words, lex, pmap):
    """Wörterbuch-Einträge, die im Satz vorkommen und anders gelesen würden als unser Pinyin."""
    txt, rd, bounds = our_readings(words, pmap)
    inside = set()
    for a, b, w in bounds:
        if w in lex and b - a > 1:
            for i in range(a, b):
                for j in range(i + 1, b + 1):
                    if (i, j) != (a, b):
                        inside.add((i, j))
    ov = {}
    for i in range(len(txt)):
        for L in range(1, 5):
            w = txt[i:i + L]
            if len(w) < L or w not in lex or (i, i + L) in inside:
                continue
            kl = syllables(lex[w])
            if len(kl) != L:
                continue
            bad, new = False, []
            for j in range(L):
                r = rd[i + j]
                if r is None:
                    new = None
                    break
                (kp, kt), (op, ot) = kl[j], r
                if kp != op:
                    bad = True
                elif kt != ot:
                    nxt = rd[i + j + 1] if i + j + 1 < len(rd) else None
                    if {kt, ot} == {2, 3} and nxt and nxt[1] == 3:
                        pass
                    elif txt[i + j] in '一不':
                        pass
                    elif 5 in (kt, ot) and txt[i + j] not in TONE_MATTERS:
                        pass
                    else:
                        bad = True
                new += list(op) + [str(ot)]
            if new and bad:
                ov[w] = new
    # Erhua (玩儿 wánr): Kokoro schreibt es als R vor dem Ton. Fehlt das Wort im Wörterbuch,
    # liest es 儿 als eigene Silbe „ér“. Darum das ganze Wort mit R eintragen.
    for a, b, w in bounds:
        if b - a < 2 or not w.endswith('儿') or rd[b - 1] is not None or any(r is None for r in rd[a:b - 1]):
            continue
        ph = []
        for r in rd[a:b - 1]:
            ph += list(r[0]) + [str(r[1])]
        ph.insert(len(ph) - 1, 'R')
        if lex.get(w) != ph:
            ov[w] = ph
    return txt, ov

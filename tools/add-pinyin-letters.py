#!/usr/bin/env python3
"""Ergänzt in der Schrift der App (Figtree) die Pinyin-Buchstaben, die ihr fehlen: ǐ ǒ ǔ ǖ ǘ ǚ ǜ und das große Ǒ.

Warum: Fehlt ein Buchstabe, nimmt Android genau für ihn die Systemschrift. „wǒ“ stand dann in zwei Schriften da, in fetter
Schrift mit einem dünnen ǒ. Im Browser fällt das nicht auf, er setzt den Buchstaben selbst zusammen.
Jeder neue Buchstabe entsteht aus Teilen, die Figtree schon hat (Grundbuchstabe und Tonzeichen), an den Ankerpunkten der
Schrift selbst. Die Lizenz (SIL OFL 1.1, ohne geschützten Namen) erlaubt das.

Aufruf (aus dem Repo-Ordner, braucht fonttools):  python3 tools/add-pinyin-letters.py
Nur nach einem Wechsel der Schriftdateien nötig, ein zweiter Lauf ändert nichts. Ob ein Buchstabe fehlt, prüft tools/check-font.mjs.
"""
import glob
import os

from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import Glyph, GlyphComponent

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MACRON, ACUTE, CARON, GRAVE, DIAERESIS = '\u0304', '\u0301', '\u030c', '\u0300', '\u0308'
# Neuer Buchstabe: Grundbuchstabe, dann die Zeichen darüber von unten nach oben.
# Große ǏǓǙ kommen nicht vor: Keine Silbe beginnt mit i, u oder ü geschrieben.
LETTERS = {'ǐ': 'ı' + CARON, 'ǒ': 'o' + CARON, 'ǔ': 'u' + CARON, 'Ǒ': 'O' + CARON,
           **{c: 'u' + DIAERESIS + mark for c, mark in zip('ǖǘǚǜ', (MACRON, ACUTE, CARON, GRAVE))}}
# Auf dem schmalen i ist das Häkchen so schmal wie der Strich, den Figtree dort selbst nimmt (uni0304.narrow), sonst stößt es an ein h.
NARROW = 0.84


def anchors(font):
    """Ankerpunkte der Schrift: (unten, Tonzeichen) → Abstand, um den das Tonzeichen verschoben wird."""
    at = {}
    for lookup in font['GPOS'].table.LookupList.Lookup:
        for sub in lookup.SubTable:
            sub = getattr(sub, 'ExtSubTable', sub)
            if sub.LookupType == 4:
                marks, bases, marked, rows = sub.MarkCoverage, sub.BaseCoverage, sub.MarkArray, [r.BaseAnchor for r in sub.BaseArray.BaseRecord]
            elif sub.LookupType == 6:
                marks, bases, marked, rows = sub.Mark1Coverage, sub.Mark2Coverage, sub.Mark1Array, [r.Mark2Anchor for r in sub.Mark2Array.Mark2Record]
            else:
                continue
            for mark, rec in zip(marks.glyphs, marked.MarkRecord):
                for base, row in zip(bases.glyphs, rows):
                    a = row[rec.Class]
                    if a:
                        at.setdefault((base, mark), (a.XCoordinate - rec.MarkAnchor.XCoordinate, a.YCoordinate - rec.MarkAnchor.YCoordinate))
    return at


def component(name, x=0, y=0, narrow=1.0):
    c = GlyphComponent()
    c.glyphName, c.x, c.y, c.flags = name, x, y, 0x4  # 0x4: Lage auf ganze Einheiten runden
    if narrow != 1.0:
        c.transform = [[narrow, 0], [0, 1]]
    return c


def add_letters(path):
    font = TTFont(path)
    cmap, glyf, at = font.getBestCmap(), font['glyf'], anchors(font)
    todo = {c: parts for c, parts in LETTERS.items() if ord(c) not in cmap}
    for c, parts in todo.items():
        base, *marks = [cmap[ord(p)] for p in parts]
        comps, below, x, y = [component(base)], base, 0, 0
        for mark in marks:
            dx, dy = at[(below, mark)]
            x, y, below = x + dx, y + dy, mark
            narrow = NARROW if parts[0] == 'ı' else 1.0
            shift = round((1 - narrow) * (glyf[mark].xMin + glyf[mark].xMax) / 2)  # schmaler, aber weiter in der Mitte
            comps.append(component(mark, x + shift, y, narrow))
        g = Glyph()
        g.numberOfContours, g.components = -1, comps
        comps[0].flags |= 0x200  # Breite des Grundbuchstabens
        name = f'uni{ord(c):04X}'
        font.setGlyphOrder(font.getGlyphOrder() + [name])
        glyf.glyphs[name] = g
        glyf.glyphOrder = font.getGlyphOrder()
        g.recalcBounds(glyf)
        font['hmtx'].metrics[name] = (font['hmtx'].metrics[base][0], g.xMin)
        for table in font['cmap'].tables:
            if table.isUnicode():
                table.cmap[ord(c)] = name
    if todo:
        font.save(path)
    return ''.join(todo)


if __name__ == '__main__':
    for path in sorted(glob.glob(os.path.join(ROOT, 'assets', 'fonts', 'Figtree-*.ttf'))):
        print(os.path.basename(path), 'ergänzt:', add_letters(path) or 'nichts')

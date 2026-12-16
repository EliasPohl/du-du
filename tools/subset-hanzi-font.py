#!/usr/bin/env python3
"""Verkleinert Noto Serif SC auf die Zeichen, die die App braucht.

Aufruf (Quell-TTFs von Google Fonts, OFL):
  pip install fonttools
  python3 tools/subset-hanzi-font.py <NotoSerifSC-500.ttf> <NotoSerifSC-700.ttf>
Nimmt alle Zeichen aus assets/data/*.json und src/ und schreibt assets/fonts/NotoSerifSC-*.ttf.
Nach neuen Texten oder Wörtern erneut laufen lassen (content:check prüft, dass nichts fehlt).
"""
import glob, json, re, sys
from fontTools import subset

chars = set()
for f in glob.glob('assets/data/*.json') + [f for f in glob.glob('src/**/*.ts*', recursive=True) if '__tests__' not in f]:
    chars.update(open(f, encoding='utf-8').read())
cjk = sorted(c for c in chars if re.match(r'[　-〿㐀-鿿＀-￯]', c))
text = ''.join(cjk) + '，。！？：；、“”‘’（）《》…—·'
open('assets/fonts/hanzi-chars.txt', 'w', encoding='utf-8').write(''.join(cjk) + '\n')
for src, weight in zip(sys.argv[1:], ['500', '700']):
    opts = subset.Options()
    opts.layout_features = ['*']
    opts.name_IDs = ['*']
    opts.notdef_outline = True
    font = subset.load_font(src, opts)
    s = subset.Subsetter(opts)
    s.populate(text=text)
    s.subset(font)
    out = f'assets/fonts/NotoSerifSC-{weight}.ttf'
    subset.save_font(font, out, opts)
    print(out, len(cjk), 'Zeichen')

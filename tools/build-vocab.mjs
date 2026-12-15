// Baut assets/data/vocab.json aus der HSK-3.0-Liste von drkameleon/complete-hsk-vocabulary (MIT).
// Aufruf: node tools/build-vocab.mjs [pfad/zu/complete.min.json]
// Ohne Pfad wird die Liste von GitHub geladen.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GRAMMAR, OTHER, THEMES, themesFor } from './themes.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = 'https://raw.githubusercontent.com/drkameleon/complete-hsk-vocabulary/main/complete.min.json';
const MAX_LEVEL = 6;

const raw = process.argv[2]
  ? JSON.parse(readFileSync(process.argv[2], 'utf8'))
  : await (await fetch(SRC)).json();

// Neue HSK-Stufen heißen in der Liste "n1" … "n7" (n7 = Stufen 7–9).
const newLevel = (levels) => {
  const n = levels.filter((l) => l.startsWith('n')).map((l) => Number(l.slice(1)));
  return n.length ? Math.min(...n) : null;
};

const words = [];
for (const e of raw) {
  const level = newLevel(e.l);
  if (!level || level > MAX_LEVEL) continue;
  const form = e.f[0];
  const meanings = form.m.slice(0, 3).map((m) => m.replace(/\s+/g, ' ').trim());
  words.push({
    h: e.s,
    p: form.i.y,
    m: meanings.join('; '),
    l: level,
    t: themesFor(form.m, e.p ?? []),
    q: e.q ?? 999999,
  });
}
words.sort((a, b) => a.l - b.l || a.q - b.q);

const themes = [...THEMES, GRAMMAR, OTHER].map(({ id, label, icon }) => ({ id, label, icon }));
// Kompakt: [hanzi, pinyin, bedeutung, stufe, themen]
const data = { source: SRC, license: 'MIT (c) Yanis Zafirópulos', themes,
  words: words.map((w) => [w.h, w.p, w.m, w.l, w.t]) };
writeFileSync(join(root, 'assets/data/vocab.json'), JSON.stringify(data));

const perLevel = {};
for (const w of words) perLevel[w.l] = (perLevel[w.l] ?? 0) + 1;
const perTheme = {};
for (const w of words) for (const t of w.t) perTheme[t] = (perTheme[t] ?? 0) + 1;
console.log('Wörter pro Stufe:', perLevel);
console.log('Wörter pro Thema:', perTheme);

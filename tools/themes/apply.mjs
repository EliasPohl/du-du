// Liest die Themen-Zuordnung von Hand (tools/themes/hskN.txt) und schreibt sie in assets/data/vocab.json.
// Aufruf: node tools/themes/apply.mjs [--check]  (--check: nur prüfen, nichts schreiben)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GRAMMAR, OTHER, THEMES } from '../themes.mjs';
import { manualThemes } from './manual.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const file = join(root, 'assets/data/vocab.json');
const vocab = JSON.parse(readFileSync(file, 'utf8'));
const { byLevel, problems } = manualThemes(vocab.words.map((w) => ({ hanzi: w[0], level: w[3] })));
for (const p of problems) console.log(p);
vocab.themes = [...THEMES, GRAMMAR, OTHER];
const count = {};
for (const w of vocab.words) {
  w[4] = byLevel.get(w[3])?.get(w[0]) ?? [OTHER.id];
  for (const t of w[4]) count[`${w[3]}:${t}`] = (count[`${w[3]}:${t}`] ?? 0) + 1;
}
if (process.argv.includes('--stats')) console.log(count);
if (problems.length) process.exitCode = 1;
if (!process.argv.includes('--check')) writeFileSync(file, JSON.stringify(vocab));

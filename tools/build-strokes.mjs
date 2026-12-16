// Baut die Strichfolge-Daten der App aus hanzi-writer-data (Make Me a Hanzi, Arphic Public License).
// Nur Zeichen aus der HSK-Wortliste und der App, verteilt auf 32 Dateien, damit das Handy beim Antippen
// eines Wortes nur eine kleine Datei liest. Die Dateien sind Assets (.hzs), nicht Teil des JS-Bundles.
// Läuft in content:check; danach darf sich nichts geändert haben.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';

import { BUCKETS, bucketOf } from '../src/lib/strokes-math.ts';

const SRC = 'node_modules/hanzi-writer-data';
const OUT = 'assets/strokes';
const vocab = JSON.parse(readFileSync('assets/data/vocab.json', 'utf8')).words;
const chars = new Set();
for (const w of vocab) for (const c of w[0]) chars.add(c);
for (const c of readFileSync('assets/fonts/hanzi-chars.txt', 'utf8')) if (/\p{Script=Han}/u.test(c)) chars.add(c);

// Steht nur in einer deutschen Erklärung („Variante von 痩“), nicht als Lernzeichen; ohne Strichdaten.
const ALLOW_MISSING = new Set(['痩']);

const buckets = Array.from({ length: BUCKETS }, () => ({}));
const missing = [];
for (const c of [...chars].sort()) {
  const p = `${SRC}/${c}.json`;
  if (!existsSync(p)) { if (!ALLOW_MISSING.has(c)) missing.push(c); continue; }
  const d = JSON.parse(readFileSync(p, 'utf8'));
  // Pfade ohne überflüssige Leerzeichen, Mittellinien als flache Zahlenliste: kleiner, gleich genau.
  const strokes = d.strokes.map((s) => s.replace(/\s*([MQLCZ])\s*/g, '$1').trim());
  const medians = d.medians.map((m) => m.flat());
  buckets[bucketOf(c)][c] = [strokes, medians];
}

mkdirSync(OUT, { recursive: true });
for (const f of readdirSync(OUT)) if (f.endsWith('.hzs')) rmSync(`${OUT}/${f}`);
const lines = [
  '// Automatisch erzeugt von tools/build-strokes.mjs. Nicht von Hand ändern.',
  '/* eslint-disable @typescript-eslint/no-require-imports */',
  '',
  'export const STROKE_FILES: number[] = [',
];
let bytes = 0;
buckets.forEach((b, i) => {
  const name = `b${String(i).padStart(2, '0')}.hzs`;
  const json = JSON.stringify(b);
  bytes += json.length;
  writeFileSync(`${OUT}/${name}`, json);
  lines.push(`  require('../../assets/strokes/${name}'),`);
});
lines.push('];', '');
writeFileSync('src/lib/stroke-files.ts', lines.join('\n'));
copyFileSync(`${SRC}/ARPHICPL.TXT`, `${OUT}/ARPHICPL.TXT`);

const n = buckets.reduce((s, b) => s + Object.keys(b).length, 0);
console.log(`Strichfolge: ${n} Zeichen in ${BUCKETS} Dateien, ${(bytes / 1024 / 1024).toFixed(2)} MB.`);
if (missing.length) {
  console.error(`Keine Strichdaten für ${missing.length} Zeichen: ${missing.join('')}`);
  process.exit(1);
}

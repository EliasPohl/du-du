// Baut assets/data/abc.json: Reihenfolge der Wörter aus vocab.json, alphabetisch nach Pinyin (src/lib/order.ts).
// So sortiert das Handy nicht bei jedem Start 5.000 Wörter (Issue #97). Ein Test prüft, dass die Datei passt.
// Aufruf: node --experimental-strip-types tools/build-order.mjs (läuft in `npm run content`).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { byPinyin } from '../src/lib/order.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const vocab = JSON.parse(readFileSync(join(root, 'assets/data/vocab.json'), 'utf8'));
const items = vocab.words.map(([hanzi, pinyin], i) => ({ hanzi, pinyin, i }));
const order = byPinyin(items).map((w) => w.i);
writeFileSync(join(root, 'assets/data/abc.json'), `${JSON.stringify(order)}\n`);
console.log(`abc.json: ${order.length} Wörter`);

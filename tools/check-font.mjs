#!/usr/bin/env node
// Prüft, dass die verkleinerte Song-Schrift (assets/fonts/NotoSerifSC-*.ttf) jedes Zeichen der App enthält.
// Fehlt eins, neu bauen: python3 tools/subset-hanzi-font.py <NotoSerifSC-500.ttf> <NotoSerifSC-700.ttf>
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const files = ['assets/data/vocab.json', 'assets/data/texts.json',
  ...readdirSync('src', { recursive: true }).filter((f) => /\.tsx?$/.test(f) && !f.includes('__tests__')).map((f) => join('src', f))];
const cjk = /[㐀-鿿]/u;
const need = new Set();
for (const f of files) for (const ch of readFileSync(f, 'utf8')) if (cjk.test(ch)) need.add(ch);
const have = new Set(readFileSync('assets/fonts/hanzi-chars.txt', 'utf8'));
const missing = [...need].filter((ch) => !have.has(ch));
if (missing.length) {
  console.error(`Schrift fehlt für ${missing.length} Zeichen: ${missing.join('')}`);
  process.exit(1);
}
console.log(`Schrift ok: ${need.size} Zeichen enthalten.`);

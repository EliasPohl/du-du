#!/usr/bin/env node
// Prüft die beiden Schriften der App:
// - Die verkleinerte Song-Schrift (assets/fonts/NotoSerifSC-*.ttf) enthält jedes chinesische Zeichen der App.
//   Fehlt eins, neu bauen: python3 tools/subset-hanzi-font.py <NotoSerifSC-500.ttf> <NotoSerifSC-700.ttf>
// - Figtree enthält jeden lateinischen Buchstaben, vor allem Pinyin mit Tonzeichen. Fehlt einer, nimmt Android für ihn die
//   Systemschrift, und „wǒ“ steht in zwei Schriften da. Ergänzen: python3 tools/add-pinyin-letters.py
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fontChars } from './font-chars.mjs';

const source = readdirSync('src', { recursive: true }).filter((f) => /\.tsx?$/.test(f) && !f.includes('__tests__')).map((f) => join('src', f));
const texts = ['assets/data/vocab.json', 'assets/data/texts.json', ...source];
const used = (wanted) => new Set(texts.flatMap((f) => [...readFileSync(f, 'utf8').normalize('NFC')].filter((ch) => wanted.test(ch))));

let failed = false;
function check(font, need, have) {
  const missing = [...need].filter((ch) => !have.has(ch));
  if (missing.length) {
    console.error(`${font}: Schrift fehlt für ${missing.length} Zeichen: ${missing.join('')}`);
    failed = true;
  }
}

const hanzi = used(/[㐀-鿿]/u);
check('NotoSerifSC', hanzi, new Set(readFileSync('assets/fonts/hanzi-chars.txt', 'utf8')));
const letters = used(/\p{Script=Latin}/u);
const files = readdirSync('assets/fonts').filter((f) => /^Figtree-.*\.ttf$/.test(f));
for (const f of files) check(f, letters, fontChars(readFileSync(join('assets/fonts', f))));

if (failed || !files.length) process.exit(1);
console.log(`Schrift ok: ${hanzi.size} chinesische Zeichen und ${letters.size} Buchstaben enthalten.`);

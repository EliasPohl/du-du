// Liest tools/lesarten.txt: deutsche Bedeutung je Lesart. Schlüssel „Wort Pinyin“.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** @type {Map<string, { w: string, p: string, de: string }>} */
export const lesarten = new Map();
const file = join(dirname(fileURLToPath(import.meta.url)), 'lesarten.txt');
for (const line of readFileSync(file, 'utf8').split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue;
  const m = /^(\S+) ([^=]+?) = (.+)$/.exec(line);
  if (!m) throw new Error(`lesarten.txt: Zeile nicht lesbar: ${line}`);
  const [, w, p, de] = m;
  if (lesarten.has(`${w} ${p}`)) throw new Error(`lesarten.txt: doppelt: ${w} ${p}`);
  lesarten.set(`${w} ${p}`, { w, p, de });
}

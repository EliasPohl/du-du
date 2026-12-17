// Themen-Zuordnung von Hand: tools/themes/hsk1.txt … hsk6.txt.
// Jede Zeile: Kürzel, Doppelpunkt, Wörter mit Leerzeichen. Ein Wort darf in mehreren Zeilen stehen.
// Nicht genannte Wörter kommen in „Weitere Wörter“.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const CODES = {
  f: 'familie', e: 'essen', z: 'zeit', n: 'zahlen', o: 'orte', v: 'verkehr', w: 'wohnen', a: 'arbeit',
  b: 'koerper', t: 'natur', g: 'gefuehle', m: 'einkaufen', h: 'freizeit', s: 'sprache', x: 'grammatik',
};
const ORDER = Object.values(CODES);
const dir = dirname(fileURLToPath(import.meta.url));

/** words: alle Wörter mit Stufe. Ergebnis: Stufe -> (Wort -> Themen) und Hinweise auf Tippfehler. */
export function manualThemes(words) {
  const byLevel = new Map();
  const problems = [];
  for (let level = 1; level <= 6; level++) {
    const known = new Set(words.filter((w) => w.level === level).map((w) => w.hanzi));
    const map = new Map();
    let lines = [];
    try { lines = readFileSync(join(dir, `hsk${level}.txt`), 'utf8').split('\n'); } catch { problems.push(`hsk${level}.txt fehlt`); }
    for (const line of lines) {
      if (!line.trim() || line.startsWith('#')) continue;
      const m = /^([a-z]):(.*)$/.exec(line);
      if (!m || !CODES[m[1]]) { problems.push(`hsk${level}: Zeile nicht lesbar: ${line}`); continue; }
      for (const w of m[2].trim().split(/\s+/).filter(Boolean)) {
        if (!known.has(w)) { problems.push(`hsk${level}: „${w}“ gibt es auf dieser Stufe nicht (${m[1]})`); continue; }
        const set = map.get(w) ?? new Set();
        set.add(CODES[m[1]]);
        map.set(w, set);
      }
    }
    byLevel.set(level, new Map([...map].map(([w, s]) => [w, [...s].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b))])));
  }
  return { byLevel, problems };
}

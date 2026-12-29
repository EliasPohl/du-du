// Liest tools/eigennamen.txt: Pinyin der Eigennamen mit großen Anfangsbuchstaben. Gebraucht beim Bauen der Texte
// (build-texts.mjs).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** @type {Map<string, { p: string, nurName: boolean }>} */
export const eigennamen = new Map();
const file = join(dirname(fileURLToPath(import.meta.url)), 'eigennamen.txt');
for (const line of readFileSync(file, 'utf8').split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue;
  const m = /^(~?)(\S+) = (\p{Lu}.*)$/u.exec(line);
  if (!m || eigennamen.has(m[2])) throw new Error(`eigennamen.txt: Zeile doppelt oder nicht lesbar: ${line}`);
  eigennamen.set(m[2], { p: m[3].trim().normalize('NFC'), nurName: !!m[1] });
}

/**
 * Pinyin eines Worts, Silbe für Silbe, mit großen Buchstaben für Eigennamen: „wáng míng“ wird „Wáng Míng“.
 * Alles andere bleibt, wie es ist. Bricht ab, wenn ein Name einer Geschichte (name) in der Liste fehlt oder anders klingt.
 */
export function grossGeschrieben(w, p, name = false) {
  const eintrag = eigennamen.get(w);
  if (!eintrag) {
    if (name) throw new Error(`Name fehlt in tools/eigennamen.txt: ${w} = ${p}`);
    return p;
  }
  if (eintrag.nurName && !name) return p;
  const buchstaben = [...eintrag.p.replace(/[ ’]/g, '')];
  const silben = p.split(' ').map((s) => buchstaben.splice(0, [...s].length).join(''));
  if (buchstaben.length || silben.join(' ').toLowerCase() !== p.toLowerCase()) {
    throw new Error(`tools/eigennamen.txt: „${w} = ${eintrag.p}“ passt nicht zum Text (${p})`);
  }
  return silben.join(' ');
}

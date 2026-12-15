// Liest die Positivliste der Produktdateien (tools/release-files.txt).
import { readFileSync } from 'node:fs';

export function releaseEntries(path = new URL('./release-files.txt', import.meta.url)) {
  return readFileSync(path, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
}

/** Gehört die Datei (Pfad relativ zum Repo, mit /) zum Produkt? */
export function inRelease(file, entries) {
  return entries.some((e) => (e.endsWith('/') ? file.startsWith(e) : file === e));
}

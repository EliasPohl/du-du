// Lange Wortlisten gliedern: Abschnitte nach Anfangsbuchstabe im Pinyin (wie das Adressbuch),
// dazu Reihen für Kachel-Raster. Die Reihenfolge der Eingabe bleibt (sie ist schon alphabetisch, order.ts).

/** Anfangsbuchstabe eines Pinyin ohne Ton, groß: „ài“ -> „A“, „lǜ“ -> „L“. Sonst „#“. */
export function initialOf(pinyin: string): string {
  const ch = pinyin.normalize('NFD').trim().charAt(0).toUpperCase();
  return /[A-Z]/.test(ch) ? ch : '#';
}

export interface LetterSection<W> { letter: string; data: W[] }

/** Aufeinanderfolgende Wörter mit gleichem Anfangsbuchstaben bilden einen Abschnitt. */
export function groupByLetter<W extends { pinyin: string }>(words: readonly W[]): LetterSection<W>[] {
  const out: LetterSection<W>[] = [];
  for (const w of words) {
    const letter = initialOf(w.pinyin);
    const last = out[out.length - 1];
    if (last && last.letter === letter) last.data.push(w);
    else out.push({ letter, data: [w] });
  }
  return out;
}

/** Teilt eine Liste in Reihen zu je `size` (letzte Reihe kürzer). */
export function chunk<W>(items: readonly W[], size: number): W[][] {
  const n = Math.max(1, Math.floor(size));
  const out: W[][] = [];
  for (let i = 0; i < items.length; i += n) out.push(items.slice(i, i + n));
  return out;
}

/** Spalten für Kacheln mit Mindestbreite in einer Zeile der Breite `width` (mindestens 2). */
export function columnsFor(width: number, minTile: number, gap: number): number {
  return Math.max(2, Math.floor((width + gap) / (minTile + gap)));
}

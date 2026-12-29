// Pinyin zum Anzeigen. In den Daten stehen die Silben einzeln („kě ài“), weil jede zu einem Zeichen gehört.

/**
 * Schreibt die Silben eines Worts zusammen, nach den Regeln für Pinyin (GB/T 16159): Vor a, o und e steht ein Apostroph
 * (kě’ài, nǚ’ér), sonst ließe sich xī’ān als xiān lesen. Eine große Silbe beginnt ein neues Wort (Wáng Míng).
 */
export function joinPinyin(p: string): string {
  return p.split(' ').reduce((word, syllable) => {
    if (!word) return syllable;
    if (/^\p{Lu}/u.test(syllable)) return `${word} ${syllable}`;
    return word + ('aoe'.includes(syllable.normalize('NFD').charAt(0)) ? '’' : '') + syllable;
  }, '');
}

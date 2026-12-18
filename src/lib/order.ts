// Alphabetische Reihenfolge nach Pinyin, wie in Wörterbüchern (Xinhua, Pleco): Silbe für Silbe,
// je Silbe erst die Buchstaben ohne Ton (ü gleich hinter u: lù, lǜ, luàn), dann der Ton 1 bis 4,
// neutral zuletzt. So stehen 安排 ān pái, 按 àn, 按照 àn zhào beieinander. Bei Gleichstand das Zeichen.
// Groß- und Kleinschreibung zählt nicht.
import type { Word } from './types';

const TONE: Record<string, number> = { '\u0304': 1, '\u0301': 2, '\u030C': 3, '\u0300': 4 };

type Syllable = { base: string; tone: number };

/** Silben eines Pinyin (getrennt an Leerzeichen, Apostroph, Bindestrich) mit Buchstaben ohne Ton und Ton (5 = neutral). */
export function pinyinKey(pinyin: string): Syllable[] {
  return pinyin.toLowerCase().normalize('NFD').split(/[\s'’-]+/).filter(Boolean).map((part) => {
    let base = '';
    let tone = 0;
    for (const ch of part) {
      if (TONE[ch]) tone = tone || TONE[ch];
      // ü als „u0“: hinter u, aber vor ua, ue, un, uo.
      else if (ch === '\u0308') base = base.endsWith('u') ? `${base}0` : base;
      else if (/[a-z0-9]/.test(ch)) base += ch;
    }
    return { base, tone: tone || 5 };
  });
}

const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

function compareKeys(a: Syllable[], b: Syllable[]): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const d = cmp(a[i].base, b[i].base) || a[i].tone - b[i].tone;
    if (d) return d;
  }
  return a.length - b.length;
}

type Sortable = Pick<Word, 'pinyin' | 'hanzi'>;

/** Vergleich zweier Wörter für die alphabetische Liste. */
export function comparePinyin(a: Sortable, b: Sortable): number {
  return compareKeys(pinyinKey(a.pinyin), pinyinKey(b.pinyin)) || cmp(a.hanzi, b.hanzi);
}

/** Neue Liste, alphabetisch nach Pinyin. Die Eingabe bleibt unverändert. */
export function byPinyin<W extends Sortable>(words: readonly W[]): W[] {
  return words.map((w) => ({ w, k: pinyinKey(w.pinyin) }))
    .sort((a, b) => compareKeys(a.k, b.k) || cmp(a.w.hanzi, b.w.hanzi))
    .map((x) => x.w);
}

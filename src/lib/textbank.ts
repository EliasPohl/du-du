import type { ReadingText } from './types';

export interface PickOptions {
  level: number;
  read: ReadonlySet<string>;
  theme?: string | null;
  /** Zufallsquelle, für Tests austauschbar */
  random?: () => number;
}

/**
 * Wählt den nächsten Lesetext:
 * 1. ungelesene Texte der eigenen Stufe (optional nur ein Thema),
 * 2. Fortsetzungsgeschichten in ihrer Reihenfolge zuerst,
 * 3. sonst zufällig; ist alles gelesen, der am längsten nicht gelesene.
 * Gibt es auf der Stufe keine Texte, wird die nächstniedrigere Stufe genutzt.
 */
export function pickNextText(texts: readonly ReadingText[], opts: PickOptions): ReadingText | null {
  const random = opts.random ?? Math.random;
  for (let level = opts.level; level >= 1; level--) {
    let pool = texts.filter((t) => t.level === level);
    if (opts.theme) {
      const themed = pool.filter((t) => t.theme === opts.theme);
      if (themed.length) pool = themed;
    }
    if (!pool.length) continue;
    const unread = pool.filter((t) => !opts.read.has(t.id));
    if (unread.length) {
      const series = unread.find((t) => t.series);
      if (series) return series;
      return unread[Math.floor(random() * unread.length)];
    }
    // Alles gelesen: nach Lese-Reihenfolge den ältesten wiederholen.
    const order = [...opts.read];
    return [...pool].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))[0];
  }
  return null;
}

/**
 * Wörter, die nach dem Siegel eines Textes in die Wiederholung kommen: alle Wörter auf der Stufe des Textes
 * oder darüber, dazu Wörter mit eigener Erklärung. Keine Namen, keine leichteren Wörter, keine Doppelten.
 */
export function wordsToReview(text: ReadingText): string[] {
  const out: string[] = [];
  for (const s of text.sentences) {
    for (const t of s.words) {
      if (!t.p || t.name || out.includes(t.w)) continue;
      if (t.g || t.l == null || t.l >= text.level) out.push(t.w);
    }
  }
  return out;
}

import type { Question, ReadingText } from './types';

export interface PickOptions {
  level: number;
  read: ReadonlySet<string>;
  theme?: string | null;
  /** Zufallsquelle, für Tests austauschbar */
  random?: () => number;
}

/**
 * Zufall, der bei gleichem Schlüssel gleich bleibt (mulberry32 über einen Text-Hash).
 * Die Startseite nimmt Tag, Stufe, Thema und gelesene Texte als Schlüssel. So springt die vorgeschlagene
 * Lektion nicht bei jedem Neuzeichnen (früher Math.random), sondern erst, wenn sich etwas davon ändert.
 */
export function seededRandom(key: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Frage mit gemischten Antworten, je Frage immer gleich. Im Quelltext steht die richtige meist oben, das verriete sie. */
export function mixQuestion(q: Question, key: string): Question {
  const random = seededRandom(key);
  const order = q.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { ...q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
}

const OPENING = new Set(['“', '‘', '（', '《']);

/**
 * Satzzeichen hängen am Wort davor, damit sie nie allein eine Zeile beginnen. Öffnende wie „““ hängen am Wort danach:
 * Die erste Hälfte von Anführungszeichen, Klammern und Titelzeichen steht im Chinesischen nie am Zeilenende.
 * (GB/T 15834-2011, 5.1.3: https://www.w3.org/zh-hans/news/2013/translation-of-gb-t-15834-2011-part-5/)
 */
export function groupTokens<W extends { w: string; p?: string }>(words: readonly W[]): W[][] {
  const groups: W[][] = [];
  let open = false; // Die letzte Gruppe wartet noch auf ihr Wort.
  for (const t of words) {
    const opens = OPENING.has(t.w);
    if (groups.length && (open || (typeof t.p !== 'string' && !opens))) groups[groups.length - 1].push(t);
    else groups.push([t]);
    open = opens;
  }
  return groups;
}

/** Themen der Texte einer Stufe, mit Zahl der Texte und der noch ungelesenen, häufigste zuerst. */
export function textThemes(texts: readonly ReadingText[], level: number, read: ReadonlySet<string>) {
  const out = new Map<string, { id: string; total: number; unread: number }>();
  for (const t of texts) {
    if (t.level !== level) continue;
    const e = out.get(t.theme) ?? { id: t.theme, total: 0, unread: 0 };
    e.total++;
    if (!read.has(t.id)) e.unread++;
    out.set(t.theme, e);
  }
  return [...out.values()].sort((a, b) => b.total - a.total || a.id.localeCompare(b.id));
}

/**
 * Wählt den nächsten Lesetext:
 * 1. ungelesene Texte der eigenen Stufe (optional nur ein Thema),
 * 2. davon ein zufälliger, egal ob „Familie Wang“ oder andere Geschichte; ist alles gelesen, der am längsten nicht gelesene.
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
      return unread[Math.floor(random() * unread.length)];
    }
    // Alles gelesen: nach Lese-Reihenfolge den ältesten wiederholen.
    const order = [...opts.read];
    return [...pool].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))[0];
  }
  return null;
}

/**
 * „Zufällig“ angetippt: immer eine andere Geschichte als die gerade gezeigte (letzte in `shown`).
 * Ungelesene zuerst, und erst wenn alle dran waren, kommt die am längsten nicht gezeigte wieder.
 * Ist nur noch die gezeigte ungelesen, kommt eine schon gelesene. Nur bei einer einzigen Geschichte bleibt sie stehen.
 */
export function shuffleText(texts: readonly ReadingText[], opts: PickOptions & { shown: readonly string[] }): ReadingText | null {
  const { level, read, theme, shown, random = Math.random } = opts;
  const current = shown[shown.length - 1];
  const others = texts.filter((t) => t.level === level && (!theme || t.theme === theme) && t.id !== current);
  if (!others.length) return pickNextText(texts, opts);
  const unread = others.filter((t) => !read.has(t.id));
  const pool = unread.length ? unread : others;
  const fresh = pool.filter((t) => !shown.includes(t.id));
  if (fresh.length) return fresh[Math.floor(random() * fresh.length)];
  return [...pool].sort((a, b) => shown.lastIndexOf(a.id) - shown.lastIndexOf(b.id))[0];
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

// Wortsuche für Wortliste und Schreiben: Zeichen, Pinyin (mit oder ohne Töne, auch als Zahl, mit oder ohne Leerzeichen, „v“ für ü)
// und Deutsch. Fehlertolerant: ab vier Buchstaben darf ein Buchstabe falsch sein, fehlen oder zu viel sein
// („Kaze“ findet „Katze“, „pengyo“ findet „péngyou“). Treffer am Wortanfang stehen vor Treffern mittendrin.
import type { Word } from './types';

/** Kleinbuchstaben, ohne Töne und Umlaut-Punkte, ohne Leerzeichen und Satzzeichen. */
export function fold(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss')
    .replace(/[\s'’·\-.,;:!?()[\]"„“]/g, '');
}

/** Ist a höchstens einen Schritt (ersetzen, einfügen, löschen) von b entfernt? */
export function withinOne(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

const hasHan = (s: string) => /\p{Script=Han}/u.test(s);

/** Die zwei Punkte auf dem ü, als eigenes Zeichen wie in der Zerlegung NFD. */
const UMLAUT = '\u0308';
/** `v`: Pinyin mit „v“ für ü */
interface Indexed { pinyin: string; v: string; terms: string[]; de: string[] }
const cache = new WeakMap<Word, Indexed>();
function index(w: Word): Indexed {
  let x = cache.get(w);
  if (!x) {
    // Deutsche und englische Bedeutungen in einzelne Begriffe zerlegen, Klammern weglassen.
    const split = (s: string) => s.replace(/\([^)]*\)/g, '').split(/[;,/]/)
      .flatMap((t) => [t, ...t.trim().split(/\s+/)]).map(fold).filter((t) => t.length > 1);
    const de = [...new Set(split(w.de))];
    const spoken = w.pinyin.normalize('NFD'), pinyin = fold(spoken);
    x = { pinyin, v: spoken.includes(UMLAUT) ? fold(spoken.replace(/u\u0308/gi, 'v')) : pinyin, terms: [...new Set([...de, ...split(w.meaning)])], de };
    cache.set(w, x);
  }
  return x;
}

/** So lange arbeitet ein Stück am Verzeichnis, in Millisekunden. Danach ist erst die App wieder dran. */
const SLICE = 8;
/**
 * Legt das Verzeichnis für die Suche an, bevor der erste Buchstabe kommt. Für alle Wörter zusammen braucht ein langsames Handy mehrere
 * Zehntelsekunden, und so lange stünde sonst die App. Was beim Tippen noch fehlt, holt die Suche selbst nach. Gibt zurück, womit man aufhört.
 */
export function prepareSearch(words: readonly Word[]): () => void {
  let i = 0;
  let timer = setTimeout(function work() {
    const end = Date.now() + SLICE;
    while (i < words.length && Date.now() < end) index(words[i++]);
    if (i < words.length) timer = setTimeout(work, 0);
  }, 0);
  return () => clearTimeout(timer);
}

/** Bis zu diesem Wert ist ein Treffer nur ein vermuteter Tippfehler. */
const TYPO = 25;

/** Was jemand eingetippt hat. `typed`: dasselbe als Pinyin, `umlaut`: mit „v“ für ü. */
interface Asked { han?: string; q: string; typed: string; umlaut: boolean }
function read(query: string): Asked {
  const raw = query.trim(), q = fold(raw);
  // Töne tippt man als Zahl („ni3hao3“), und für ü steht auf der Tastatur „v“, weil Pinyin den Buchstaben sonst nicht braucht.
  return { han: hasHan(raw) ? raw : undefined, q, typed: q.replace(/([a-z])\d/g, '$1'), umlaut: q.includes('v') };
}

/** Ein Buchstabe anders, ab sechs Buchstaben auch am Wortanfang („Schwest“ für „Schwester“); bei kürzeren wäre das zu ungenau („Kaze“ fände sonst „Kamera“). */
const near = (q: string, t: string): number =>
  (withinOne(q, t) ? TYPO : q.length >= 6 && t.length > q.length && withinOne(q, t.slice(0, q.length)) ? TYPO - 5 : 0);

/** Wie gut passt ein Wort zur Suche? 0 = gar nicht. */
function score(w: Word, { han, q, typed, umlaut }: Asked): number {
  if (han) return w.hanzi === han ? 100 : w.hanzi.includes(han) ? 80 : 0;
  if (!q) return 0;
  const x = index(w), pinyin = umlaut ? x.v : x.pinyin;
  let best = 0;
  if (pinyin === typed) best = 95;
  else if (pinyin.startsWith(typed)) best = 70;
  else if (typed.length >= 2 && pinyin.includes(typed)) best = 45;
  for (const t of x.terms) {
    if (t === q) return Math.max(best, 90);
    if (t.startsWith(q)) best = Math.max(best, 65);
    else if (q.length >= 3 && t.includes(q)) best = Math.max(best, 40);
  }
  if (best || typed.length < 4) return best;
  // Tippfehler: nur Pinyin und Deutsch. Englische Bedeutungen brächten Zufallstreffer („Kaze“ ≈ „gaze“).
  best = near(typed, pinyin);
  for (const t of x.de) { if (best) break; best = near(q, t); }
  return best;
}

/** Wörter außerhalb der HSK-Liste (Stufe 0) stehen hinter allen Stufen. */
const rank = (w: Word) => w.level || 99;

/** Treffer, bester zuerst; bei gleicher Güte niedrigere HSK-Stufe und Liste-Reihenfolge (häufige Wörter zuerst). */
export function searchWords<W extends Word>(words: readonly W[], query: string): W[] {
  if (!query.trim()) return [...words];
  const asked = read(query);
  const hits = words.map((w, i) => ({ w, i, s: score(w, asked) })).filter((x) => x.s > 0);
  // „Katze“ soll nicht auch „Sätze“ finden: Vermutete Tippfehler nur, wenn sonst nichts passt.
  const sure = hits.filter((x) => x.s > TYPO);
  return (sure.length ? sure : hits)
    .sort((a, b) => b.s - a.s || rank(a.w) - rank(b.w) || a.i - b.i)
    .map((x) => x.w);
}

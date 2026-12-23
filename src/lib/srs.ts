import { createEmptyCard, fsrs, Rating, State, type Card } from 'ts-fsrs';

/** Wiederholkarte eines Wortes. Gespeichert wird sie als JSON. */
export interface WordCard {
  hanzi: string;
  /** Text, aus dem das Wort stammt (für den Beispielsatz) */
  fromText?: string;
  card: Card;
  /** Nur durch den Stern angelegt: Stern weg nimmt auch die Karte weg. Karten aus Geschichten behalten ihren Lernstand. */
  star?: boolean;
}

// Ziel: 90 % Erinnerung. Fuzz verteilt fällige Karten etwas, damit keine Lawinen entstehen.
const scheduler = fsrs({ request_retention: 0.9, enable_fuzz: true, maximum_interval: 365 });

export function newCard(hanzi: string, fromText?: string, now = new Date()): WordCard {
  return { hanzi, fromText, card: createEmptyCard(now) };
}

/**
 * Zwei Knöpfe statt vier (Empfehlung aus der Wettbewerbsanalyse):
 * „Gewusst“ = Good, „Nochmal“ = Again. FSRS arbeitet damit genauso.
 */
export function review(wc: WordCard, knew: boolean, now = new Date()): WordCard {
  const { card } = scheduler.next(wc.card, now, knew ? Rating.Good : Rating.Again);
  return { ...wc, card };
}

export const isDue = (wc: WordCard, now = new Date()) => new Date(wc.card.due).getTime() <= now.getTime();

export function dueCards(cards: readonly WordCard[], now = new Date(), limit = 20): WordCard[] {
  return cards
    .filter((c) => isDue(c, now))
    .sort((a, b) => new Date(a.card.due).getTime() - new Date(b.card.due).getTime())
    .slice(0, limit);
}

/**
 * Zahl fälliger Karten (höchstens eine Runde). `tick` stößt nur das Neuberechnen an; gezählt wird bis jetzt,
 * damit gerade gemerkte Wörter sofort dabei sind.
 */
export const dueCount = (cards: Record<string, WordCard>, tick: Date): number =>
  dueCards(Object.values(cards), new Date(Math.max(tick.getTime(), Date.now()))).length;

/** Stern gesetzt: vorhandene Karte bleibt, wie sie ist; sonst entsteht eine neue. */
export function starCard(wc: WordCard | undefined, hanzi: string, fromText?: string, now = new Date()): WordCard {
  return wc ?? { ...newCard(hanzi, fromText, now), star: true };
}

/** Stern weggenommen: undefined = Karte entfernen. Wörter aus einer Geschichte behalten Karte und Lernstand. */
export const unstarCard = (wc: WordCard | undefined): WordCard | undefined => (wc?.star ? undefined : wc);

/** Wortstatus wie bei LingQ: neu → lernend → bekannt (ab 21 Tagen Stabilität). */
export function wordStatus(wc: WordCard | undefined): 'new' | 'learning' | 'known' {
  if (!wc) return 'new';
  if (wc.card.state === State.Review && wc.card.stability >= 21) return 'known';
  return 'learning';
}

/** Nach JSON-Speicherung sind Datumsfelder Strings; ts-fsrs akzeptiert beides. */
export function reviveCard(raw: WordCard): WordCard {
  return { ...raw, card: { ...raw.card, due: new Date(raw.card.due),
    last_review: raw.card.last_review ? new Date(raw.card.last_review) : undefined } };
}

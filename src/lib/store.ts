import { kv } from './kv';
import { useSyncExternalStore } from 'react';
import { dayKey, nextStreak } from './days';
import { newCard, reviveCard, review, starCard, unstarCard, type WordCard } from './srs';

export type PinyinMode = 'all' | 'new' | 'off';
/** Hell, dunkel oder wie das Handy eingestellt ist. */
export type Appearance = 'system' | 'light' | 'dark';

export interface Settings {
  level: number | null; // null = noch nicht gewählt (Onboarding)
  pinyin: PinyinMode;
  fontScale: number; // 0.85 … 1.4
  slowRate: number; // Vorlese-Tempo „langsam“
  voice: 'f' | 'm'; // Vorlese-Stimme: Frau oder Mann (tools/audio/voice.json)
  showTranslation: boolean;
  dailyGoalMin: number;
  tourSeen: boolean; // Einführung einmal gesehen (unter „Ich“ jederzeit wieder aufrufbar)
  reminder: boolean; // tägliche Erinnerung (aus, bis man sie einschaltet)
  reminderHour: number; // volle Stunde, siehe REMINDER_HOURS in reminder.ts
  appearance: Appearance;
}

export interface Progress {
  readTexts: string[]; // in Lese-Reihenfolge
  streak: number;
  lastDay: string | null;
  minutesByDay: Record<string, number>;
  spokenSentences: number;
  bestScores: Record<string, number>; // "textId:satz" → Prozent
  written: Record<string, number>; // Wort → wie oft fertig geschrieben (Schreiben üben)
}

export interface AppState {
  settings: Settings;
  progress: Progress;
  cards: Record<string, WordCard>; // hanzi → Karte
  starred: string[];
}

const KEY = 'dudu.state.v1';
/** Hier landet ein Lernstand, der sich nicht entziffern ließ, bevor ein neuer an seine Stelle tritt. */
const ASIDE = `${KEY}.unlesbar`;

const initial: AppState = {
  settings: { level: null, pinyin: 'all', fontScale: 1, slowRate: 0.7, voice: 'f', showTranslation: false, dailyGoalMin: 10, tourSeen: false, reminder: false, reminderHour: 18, appearance: 'system' },
  progress: { readTexts: [], streak: 0, lastDay: null, minutesByDay: {}, spokenSentences: 0, bestScores: {}, written: {} },
  cards: {},
  starred: [],
};

/** Lernkarten aus dem Speicher. Eine kaputte fällt weg, die anderen bleiben. */
function reviveCards(raw: Record<string, WordCard> = {}): Record<string, WordCard> {
  return Object.fromEntries(Object.entries(raw).flatMap(([hanzi, old]) => {
    try {
      const card = reviveCard(old);
      return Number.isNaN(card.card.due.getTime()) ? [] : [[hanzi, card]];
    } catch { return []; }
  }));
}

/**
 * Der gespeicherte Stand lässt sich gerade nicht lesen, etwa weil auf dem Handy kein Platz mehr ist. Bis das wieder geht, wird nichts
 * darüber geschrieben, sonst wäre aller Fortschritt weg.
 */
let unread = false;

/** Der gespeicherte Stand. null: Es gibt keinen, oder er lässt sich nicht lesen. */
function load(): AppState | null {
  const raw = kv.get(KEY);
  unread = raw === undefined;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      settings: { ...initial.settings, ...parsed.settings },
      progress: { ...initial.progress, ...parsed.progress },
      cards: reviveCards(parsed.cards),
      starred: parsed.starred ?? [],
    };
  } catch {
    kv.set(ASIDE, raw);
    return null;
  }
}

let state: AppState = load() ?? initial;
const listeners = new Set<() => void>();

/** Das JSON jeder Karte. Eine Karte ändert sich nie, es entsteht immer eine neue: So wird beim Speichern nur diese umgeschrieben. */
const cardJson = new WeakMap<WordCard, string>();

/** Der Lernstand als JSON. Gespeichert wird nach jedem „Gewusst“, und nach Jahren sind es Tausende Karten. */
function toJson({ cards, ...rest }: AppState): string {
  const list = Object.entries(cards).map(([hanzi, card]) => {
    const json = cardJson.get(card) ?? JSON.stringify(card);
    cardJson.set(card, json);
    return `${JSON.stringify(hanzi)}:${json}`;
  });
  return `${JSON.stringify(rest).slice(0, -1)},"cards":{${list.join(',')}}}`;
}

function set(next: AppState) {
  // Ging das Lesen beim Start nicht, geht es vielleicht jetzt. Dann gilt wieder der alte Stand und nicht der leere, mit dem die App lief.
  state = (unread && load()) || next;
  if (!unread) kv.set(KEY, toJson(state));
  listeners.forEach((l) => l());
}

// Im Browser kann die App in zwei Fenstern offen sein. Was im anderen gelernt wurde, gilt auch hier, sonst schriebe dieses Fenster es beim
// nächsten Speichern weg.
kv.watch?.(KEY, () => {
  const next = load();
  if (!next) return;
  state = next;
  listeners.forEach((l) => l());
});

export const getState = () => state;

export function useApp<T>(select: (s: AppState) => T): T {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => select(state),
  );
}

/** Zählt Lernaktivität für heute (Serie + Minuten). */
function touch(s: AppState, minutes = 0): Progress {
  const today = dayKey();
  return {
    ...s.progress,
    streak: nextStreak(s.progress.streak, s.progress.lastDay, today),
    lastDay: today,
    minutesByDay: { ...s.progress.minutesByDay, [today]: (s.progress.minutesByDay[today] ?? 0) + minutes },
  };
}

export const actions = {
  updateSettings(patch: Partial<Settings>) {
    set({ ...state, settings: { ...state.settings, ...patch } });
  },
  /** Lernzeit in Minuten (auch Bruchteile). Als Lerntag zählt sie erst ab einer Minute, kurzes Nachsehen nicht. */
  addMinutes(min: number) {
    const today = dayKey();
    const total = (state.progress.minutesByDay[today] ?? 0) + min;
    set({ ...state, progress: total >= 1 ? touch(state, min)
      : { ...state.progress, minutesByDay: { ...state.progress.minutesByDay, [today]: total } } });
  },
  /** Siegel: Text gilt als gelesen, seine neuen Wörter kommen sofort in die Wiederholung. Gibt die Zahl neuer Wörter zurück. */
  finishText(id: string, words: string[] = []) {
    const readTexts = [...state.progress.readTexts.filter((t) => t !== id), id];
    const cards = { ...state.cards };
    let added = 0;
    for (const w of words) {
      if (!cards[w]) { cards[w] = newCard(w, id); added++; }
      else if (cards[w].star) cards[w] = { ...cards[w], star: undefined }; // gehört jetzt zur Geschichte
    }
    set({ ...state, cards, progress: { ...touch(state), readTexts } });
    return added;
  },
  /** Stern: Wort merken (kommt in „Meine“ und in die Wiederholung) oder wieder entfernen. Lernstand aus Geschichten bleibt. */
  toggleStar(hanzi: string, fromText?: string) {
    if (state.starred.includes(hanzi)) {
      const { [hanzi]: old, ...cards } = state.cards;
      const keep = unstarCard(old);
      if (keep) cards[hanzi] = keep;
      set({ ...state, starred: state.starred.filter((h) => h !== hanzi), cards });
      return;
    }
    const cards = { ...state.cards, [hanzi]: starCard(state.cards[hanzi], hanzi, fromText) };
    set({ ...state, starred: [...state.starred, hanzi], cards });
  },
  reviewWord(hanzi: string, knew: boolean) {
    const c = state.cards[hanzi];
    if (!c) return;
    set({ ...state, cards: { ...state.cards, [hanzi]: review(c, knew) }, progress: touch(state) });
  },
  recordSpeech(key: string, percent: number) {
    const best = Math.max(state.progress.bestScores[key] ?? 0, percent);
    set({ ...state, progress: { ...touch(state), spokenSentences: state.progress.spokenSentences + 1,
      bestScores: { ...state.progress.bestScores, [key]: best } } });
  },
  /** Schreiben üben: ein Wort ist fertig geschrieben. */
  recordWriting(hanzi: string) {
    const written = { ...state.progress.written, [hanzi]: (state.progress.written[hanzi] ?? 0) + 1 };
    set({ ...state, progress: { ...touch(state), written } });
  },
  /** Löscht alles auf diesem Gerät, auch einen Lernstand, der sich nicht lesen ließ. */
  reset() {
    kv.set(ASIDE, '');
    unread = false;
    set(initial);
  },
};

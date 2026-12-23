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

const initial: AppState = {
  settings: { level: null, pinyin: 'all', fontScale: 1, slowRate: 0.7, voice: 'f', showTranslation: false, dailyGoalMin: 10, tourSeen: false, reminder: false, reminderHour: 18, appearance: 'system' },
  progress: { readTexts: [], streak: 0, lastDay: null, minutesByDay: {}, spokenSentences: 0, bestScores: {}, written: {} },
  cards: {},
  starred: [],
};

function load(): AppState {
  try {
    const raw = kv.get(KEY);
    if (!raw) return initial;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const cards: Record<string, WordCard> = {};
    for (const [k, v] of Object.entries(parsed.cards ?? {})) cards[k] = reviveCard(v);
    return {
      settings: { ...initial.settings, ...parsed.settings },
      progress: { ...initial.progress, ...parsed.progress },
      cards,
      starred: parsed.starred ?? [],
    };
  } catch {
    return initial;
  }
}

let state: AppState = load();
const listeners = new Set<() => void>();

function set(next: AppState) {
  state = next;
  kv.set(KEY, JSON.stringify(state));
  listeners.forEach((l) => l());
}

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
  reset() {
    set(initial);
  },
};

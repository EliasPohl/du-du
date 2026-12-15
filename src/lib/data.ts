import type { ReadingText, Theme, Word } from './types';

// Die Daten werden beim Bauen der App eingebettet (tools/build-vocab.mjs, tools/build-texts.mjs).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const vocabJson = require('../../assets/data/vocab.json') as {
  themes: Theme[];
  words: [string, string, string, number, string[]][];
};
// eslint-disable-next-line @typescript-eslint/no-require-imports
const textsJson = require('../../assets/data/texts.json') as { texts: ReadingText[] };

export const THEMES: Theme[] = vocabJson.themes;
export const WORDS: Word[] = vocabJson.words.map(([hanzi, pinyin, meaning, level, themes]) => ({
  hanzi, pinyin, meaning, level, themes,
}));
export const TEXTS: ReadingText[] = textsJson.texts;
export const LEVELS = [1, 2, 3, 4, 5, 6] as const;

const byHanzi = new Map<string, Word>();
for (const w of WORDS) if (!byHanzi.has(w.hanzi)) byHanzi.set(w.hanzi, w);

export const lookupWord = (hanzi: string): Word | undefined => byHanzi.get(hanzi);
export const themeById = (id: string): Theme | undefined => THEMES.find((t) => t.id === id);
export const textById = (id: string): ReadingText | undefined => TEXTS.find((t) => t.id === id);

/** Stufen, für die es schon Lesetexte gibt. */
export const levelsWithTexts = (): number[] => [...new Set(TEXTS.map((t) => t.level))].sort();

/** Kurze Bedeutung: Einträge wie "(dialect) …" oder "(coll.) …" nach hinten, höchstens n Teile. */
export function shortMeaning(meaning: string, n = 2): string {
  const parts = meaning.split('; ').map((p) => p.trim()).filter(Boolean);
  const plain = parts.filter((p) => !/^\((dialect|coll\.|old|archaic|literary|Tw|abbr\.)/i.test(p));
  return (plain.length ? plain : parts).slice(0, n).join('; ');
}

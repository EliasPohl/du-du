export type ThemeId = string;

export interface Theme {
  id: ThemeId;
  label: string;
  icon: string;
}

/** Eintrag der HSK-Liste. */
export interface Word {
  hanzi: string;
  pinyin: string;
  /** Deutsche Bedeutung (HanDeDict), leer wenn keine gefunden */
  de: string;
  /** Englische Bedeutung (CC-CEDICT) */
  meaning: string;
  level: number;
  themes: ThemeId[];
}

/** Ein Wort im Lesetext. Satzzeichen haben kein Pinyin. */
export interface TextToken {
  w: string;
  p?: string;
  /** HSK-Stufe des Wortes, null = nicht in der Liste */
  l?: number | null;
  /** Eigenname */
  name?: boolean;
  /** Deutsche Erklärung für Wörter außerhalb der HSK-Liste */
  g?: string;
}

export interface Sentence {
  de: string;
  words: TextToken[];
}

export interface Question {
  q: string;
  options: string[];
  answer: number;
}

export interface ReadingText {
  id: string;
  level: number;
  theme: ThemeId;
  series: string | null;
  title: { zh: string; de: string };
  sentences: Sentence[];
  questions: Question[];
  coverage: number;
}

export const isWord = (t: TextToken): t is TextToken & { p: string } => typeof t.p === 'string';

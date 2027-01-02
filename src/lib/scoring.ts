import { pinyin } from 'pinyin-pro';
import { isWord, type Sentence } from './types';

export type SyllableStatus = 'ok' | 'tone' | 'wrong' | 'missing';

export interface SyllableResult {
  char: string;
  expected: string; // Pinyin mit Tonzeichen
  heard: string | null; // erkannte Silbe, Pinyin mit Tonzeichen
  status: SyllableStatus;
  /** 0, 25, 50 oder 100: bewusst grobe Stufen, feiner misst die Spracherkennung nicht (ADR 0003). */
  percent: number;
}

export interface Score {
  syllables: SyllableResult[];
  /** 0 … 100, Durchschnitt der Silben */
  percent: number;
  ok: number;
  tone: number;
  wrong: number;
  missing: number;
}

interface Syl { char: string; base: string; tone: number; mark: string }

const PUNCT = /[\s，。！？：；、“”‘’（）《》…—,.!?:;"'()]/g;

const TONE_MARKS = '\u0304\u0301\u030c\u0300'; // ā á ǎ à

/** 'shì' → { base: 'shi', tone: 4 }, ohne Zeichen Ton 0. Grundlage ist das Pinyin, denn 只 kann zhī oder zhǐ sein. */
function toSyl(char: string, mark: string): Syl {
  const parts = [...mark.toLowerCase().normalize('NFD')];
  const tone = parts.reduce((t, c) => t || TONE_MARKS.indexOf(c) + 1, 0);
  return { char, mark, base: parts.filter((c) => !TONE_MARKS.includes(c)).join('').normalize('NFC'), tone };
}

function analyse(text: string): Syl[] {
  const clean = text.replace(PUNCT, '');
  if (!clean) return [];
  const marks = pinyin(clean, { type: 'array', toneSandhi: true, nonZh: 'removed' });
  const chars = [...clean].filter((c) => /\p{Script=Han}/u.test(c));
  return chars.map((c, i) => toSyl(c, marks[i] ?? ''));
}

/** Silben des Zielsatzes, mit dem Pinyin aus der Textbank (inkl. Sandhi). */
export function targetSyllables(sentence: Sentence): Syl[] {
  const out: Syl[] = [];
  for (const t of sentence.words) {
    if (!isWord(t)) continue;
    const marks = t.p.split(' ');
    [...t.w].forEach((c, i) => out.push(toSyl(c, marks[i] ?? '')));
  }
  return out;
}

const toneOk = (expected: Syl, heard: Syl) =>
  expected.tone === heard.tone || expected.tone === 0 || expected.tone === 5;

const DIGITS = '零一二三四五六七八九';
/** Zahl als chinesische Zahlwörter (bis 99 999 999): 25 → 二十五, 105 → 一百零五, 10 → 十. */
export function hanNumber(n: number): string {
  if (n === 0) return DIGITS[0];
  if (n >= 10000) {
    const rest = n % 10000;
    return `${hanNumber(Math.floor(n / 10000))}万${rest ? (rest < 1000 ? '零' : '') + hanNumber(rest) : ''}`;
  }
  const units = ['', '十', '百', '千'];
  const ds = String(n);
  let out = '';
  let gap = false;
  [...ds].forEach((d, i) => {
    if (d === '0') { gap = true; return; }
    if (gap && out) out += DIGITS[0];
    gap = false;
    out += DIGITS[Number(d)] + units[ds.length - 1 - i];
  });
  return out.replace(/^一十/, '十');
}

/** Zahl, wie die Erkennung sie schreibt: „3“, „8:30“, „49.5“, „30%“, „-25°C“. */
const NUMBER = /([-−])?(\d+)(?:([:：.])(\d+))?\s*(%|℃|°C?)?/g;
/** Volle, halbe und Viertelstunden haben eigene Namen: 8:30 ist oft 八点半. */
const QUARTERS: Record<string, string[]> = { '00': ['整', '钟'], 15: ['一刻'], 30: ['半'], 45: ['三刻'] };
const oneByOne = (digits: string) => [...digits].map((d) => DIGITS[Number(d)]).join('');

/** Ganze Zahl als Zahl, mit 两 statt 二 (2200 als 两千二百 oder 两千两百) und Ziffer für Ziffer. */
function readNumber(digits: string): string[] {
  if (digits.length > 8) return [oneByOne(digits)];
  const whole = hanNumber(Number(digits));
  return [whole, whole.replace(/^二(?=$|[百千万])/, '两'), whole.replace(/(^|[^十零])二(?=$|[百千万])/g, '$1两'), oneByOne(digits)];
}

/** Alle Arten, eine Zahl zu sprechen. Was zu viel gehört ist, stört die Bewertung nicht, darum reicht „acht Uhr dreißig Minuten“ auch ohne „Minuten“. */
function readings([, minus, a, sign, b, unit]: RegExpMatchArray): string[] {
  let forms = readNumber(a);
  if (b && sign === '.') forms = forms.map((f) => `${f}点${oneByOne(b)}`);
  else if (b) {
    const number = hanNumber(Number(b)), minutes = [`${b[0] === '0' ? '零' : ''}${number}分`, ...(QUARTERS[b] ?? [])];
    forms = [...forms.flatMap((f) => minutes.map((m) => `${f}点${m}`)), `${forms[0]}比${number}`];
  }
  if (unit) forms = forms.map((f) => (unit === '%' ? `百分之${f}` : `${f}度`));
  if (minus) forms = forms.flatMap((f) => [`零下${f}`, `负${f}`, f]);
  return [...new Set(forms)];
}

/**
 * Die Erkennung schreibt Zahlen oft als Ziffern („3只猫“, „2008年“). Zerlegt den Text in Stücke und nennt zu jedem alle Arten, es zu sprechen.
 * Nur Zahlen haben mehr als eine.
 */
export function spokenForms(text: string): string[][] {
  const parts: string[][] = [];
  let from = 0;
  for (const m of text.matchAll(NUMBER)) {
    parts.push([text.slice(from, m.index)], readings(m));
    from = m.index + m[0].length;
  }
  return [...parts, [text.slice(from)]];
}

/** Bewertet einen Versuch. Bei Ziffern zählt für jede Zahl die Lesart, die am besten zum Satz passt: „第2天8点“ ist einmal 二, einmal 八. */
export function scoreAttempt(sentence: Sentence, recognized: string): Score {
  const parts = spokenForms(recognized), said = parts.map(([first]) => first);
  let best = scoreForm(sentence, said.join(''));
  parts.forEach(([, ...others], i) => {
    for (const form of others) {
      const before = said[i];
      said[i] = form;
      const next = scoreForm(sentence, said.join(''));
      if (next.percent > best.percent) best = next; else said[i] = before;
    }
  });
  return best;
}

/** 'zhong' → ['zh', 'ong']; gleich geschriebene, aber anders klingende Auslaute werden unterschieden. */
function split(base: string): [string, string] {
  const m = /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?(.*)$/.exec(base);
  const initial = m?.[1] ?? '';
  let final = m?.[2] ?? base;
  if (/^[jqxy]$/.test(initial)) final = final.replace(/^u/, 'ü'); // ju klingt wie jü, nicht wie zhu
  if (/^(zh|ch|sh|[rzcs])$/.test(initial) && final === 'i') final = 'ï'; // shi klingt anders als xi
  return [initial, final];
}

/** Bei anderer Silbe: 25, wenn wenigstens Anlaut oder Auslaut stimmt, sonst 0. */
function nearPercent(expected: string, heard: string): number {
  const [ei, ef] = split(expected), [hi, hf] = split(heard);
  return (ei !== '' && ei === hi) || ef === hf ? 25 : 0;
}

/**
 * Vergleicht den erkannten Text mit dem Zielsatz Silbe für Silbe.
 * Ausrichtung per Levenshtein über die Silben ohne Ton; danach wird der Ton verglichen.
 * Gleiches Schriftzeichen gilt immer als richtig (die Erkennung hat es so verstanden).
 */
function scoreForm(sentence: Sentence, recognized: string): Score {
  const target = targetSyllables(sentence);
  const heard = analyse(recognized);
  const n = target.length, m = heard.length;
  const same = (a: Syl, b: Syl) => a.char === b.char || a.base === b.base;

  const d: number[][] = Array.from({ length: n + 1 }, (_, i) =>
    Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const cost = same(target[i - 1], heard[j - 1]) ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
    }
  }

  const res: SyllableResult[] = new Array(n);
  let i = n, j = m;
  while (i > 0) {
    const t = target[i - 1];
    if (j > 0 && d[i][j] === d[i - 1][j - 1] + (same(t, heard[j - 1]) ? 0 : 1)) {
      const h = heard[j - 1];
      let status: SyllableStatus;
      if (t.char === h.char) status = 'ok';
      else if (t.base === h.base) status = toneOk(t, h) ? 'ok' : 'tone';
      else status = 'wrong';
      const percent = status === 'ok' ? 100 : status === 'tone' ? 50 : nearPercent(t.base, h.base);
      res[i - 1] = { char: t.char, expected: t.mark, heard: h.mark, status, percent };
      i--; j--;
    } else if (j > 0 && d[i][j] === d[i][j - 1] + 1) {
      j--; // zusätzlich gesprochene Silbe, ignorieren
    } else {
      res[i - 1] = { char: t.char, expected: t.mark, heard: null, status: 'missing', percent: 0 };
      i--;
    }
  }

  const count = (s: SyllableStatus) => res.filter((r) => r.status === s).length;
  return {
    syllables: res,
    percent: n ? Math.round(res.reduce((sum, r) => sum + r.percent, 0) / n) : 0,
    ok: count('ok'), tone: count('tone'), wrong: count('wrong'), missing: count('missing'),
  };
}

/** Freundliche Rückmeldung statt nackter Prozentzahl. */
export function feedback(score: Score): { title: string; hint: string } {
  if (score.percent >= 90) return { title: 'Sehr gut!', hint: 'Das klang richtig sauber.' };
  if (score.percent >= 70) {
    return score.tone > 0
      ? { title: 'Gut!', hint: 'Achte noch auf die Töne der markierten Silben.' }
      : { title: 'Gut!', hint: 'Nur ein paar Silben fehlen noch.' };
  }
  if (score.missing > score.syllables.length / 2) {
    return { title: 'Nochmal?', hint: 'Ich habe nur einen Teil gehört. Sprich ruhig etwas lauter.' };
  }
  return { title: 'Weiter üben', hint: 'Hör dir den Satz noch einmal langsam an und sprich mit.' };
}

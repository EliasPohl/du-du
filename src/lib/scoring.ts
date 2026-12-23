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

/** 'shì' → { base: 'shi', tone: 4 } über pinyin-pro im Zahlenformat. */
function toSyl(char: string, mark: string, num: string): Syl {
  const m = /^([a-zü]+?)([0-5])?$/.exec(num.toLowerCase().replace('v', 'ü'));
  return { char, mark, base: m ? m[1] : num, tone: m && m[2] ? Number(m[2]) : 0 };
}

function analyse(text: string): Syl[] {
  const clean = text.replace(PUNCT, '');
  if (!clean) return [];
  const marks = pinyin(clean, { type: 'array', toneSandhi: true, nonZh: 'removed' });
  const nums = pinyin(clean, { type: 'array', toneType: 'num', toneSandhi: true, nonZh: 'removed' });
  const chars = [...clean].filter((c) => /\p{Script=Han}/u.test(c));
  return chars.map((c, i) => toSyl(c, marks[i] ?? '', nums[i] ?? ''));
}

/** Silben des Zielsatzes, mit dem Pinyin aus der Textbank (inkl. Sandhi). */
export function targetSyllables(sentence: Sentence): Syl[] {
  const out: Syl[] = [];
  for (const t of sentence.words) {
    if (!isWord(t)) continue;
    const chars = [...t.w];
    const marks = t.p.split(' ');
    const nums = pinyin(t.w, { type: 'array', toneType: 'num', toneSandhi: true });
    chars.forEach((c, i) => out.push(toSyl(c, marks[i] ?? '', nums[i] ?? '')));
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

/**
 * Die Erkennung schreibt Zahlen oft als Ziffern („3只猫“, „2008年“). Mögliche gesprochene Formen: als Zahl,
 * Ziffer für Ziffer und mit 两 statt 二. Ohne Ziffern bleibt der Text, wie er ist.
 */
export function spokenForms(text: string): string[] {
  if (!/\d/.test(text)) return [text];
  const t = text.replace(/(\d+(?:\.\d+)?)\s*%/g, '百分之$1').replace(/(\d)[:：](\d)/g, '$1点$2');
  const number = t.replace(/\d+/g, (d) => (d.length > 8 ? [...d].map((x) => DIGITS[Number(x)]).join('') : hanNumber(Number(d))));
  const single = t.replace(/\d/g, (d) => DIGITS[Number(d)]);
  const pair = number.replace(/二(?=[百千万])/g, '两').replace(/(^|[^十百千万零一二三四五六七八九])二(?![十一二三四五六七八九零])/g, '$1两');
  return [...new Set([number, single, pair])];
}

/** Bewertet einen Versuch; bei Ziffern zählt die Lesart, die am besten zum Satz passt. */
export function scoreAttempt(sentence: Sentence, recognized: string): Score {
  return spokenForms(recognized).map((f) => scoreForm(sentence, f)).reduce((a, b) => (b.percent > a.percent ? b : a));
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

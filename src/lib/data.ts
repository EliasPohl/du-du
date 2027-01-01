import { byPinyin } from './order';
import type { ReadingText, TextToken, Theme, Word } from './types';

// Die Daten werden beim Bauen der App eingebettet (tools/build-vocab.mjs, tools/build-texts.mjs).
const vocabJson = require('../../assets/data/vocab.json') as {
  themes: Theme[];
  words: [string, string, string, number, string[], string][];
};
const textsJson = require('../../assets/data/texts.json') as {
  texts: ReadingText[]; extra: [string, string, string][]; readings: [string, string, string][]; names: [string, string, 0 | 1][];
};
// Reihenfolge nach Pinyin, beim Bauen berechnet (tools/build-order.mjs), damit der Start nicht 5.000 Wörter sortiert.
const abcJson = require('../../assets/data/abc.json') as number[];

export const THEMES: Theme[] = vocabJson.themes;
/** Themen nur für Geschichten. Sie ordnen keine Wörter und fehlen darum in THEMES (Wortliste, Schreiben). */
export const STORY_THEMES: Theme[] = [{ id: 'sagen', label: 'Sagen & Fabeln', icon: '龙' }];
export const WORDS: Word[] = vocabJson.words.map(([hanzi, pinyin, meaning, level, themes, de]) => ({
  hanzi, pinyin, meaning, level, themes, de: de ?? '',
}));

/** Alle Wörter alphabetisch nach Pinyin, für Wortliste und Schreiben (Wunsch aus Feedback #95). */
export const WORDS_ABC: Word[] = abcJson.map((i) => WORDS[i]);
/** Bedeutung zum Anzeigen: Deutsch, sonst Englisch gekürzt. */
export const meaningOf = (w: Word, n = 2): string => w.de || shortMeaning(w.meaning, n);
export const TEXTS: ReadingText[] = textsJson.texts;
/**
 * Eigennamen groß schreiben: „Wáng Míng“ (tools/eigennamen.txt). In den Sätzen stehen sie klein, weil an der Schreibung dort die
 * Kennung ihrer Aufnahme hängt. Mit 1 gilt die Zeile nur, wo das Wort wirklich ein Name ist (王 heißt sonst „König“).
 */
const NAMES = new Map(textsJson.names.map(([w, p, onlyAsName]) => [w, { p, onlyAsName }]));
for (const text of TEXTS) for (const s of text.sentences) for (const t of s.words) {
  const name = NAMES.get(t.w);
  if (name && (t.name || !name.onlyAsName)) t.p = name.p;
}
/** Wörter der Geschichten, die nicht in der HSK-Liste stehen (Stufe 0), mit deutscher Bedeutung. */
export const EXTRA_WORDS: Word[] = textsJson.extra.map(([hanzi, pinyin, de]) => ({ hanzi, pinyin, de, meaning: '', level: 0, themes: [] }));
/** Alles, was die Suche über alle Stufen findet. */
export const ALL_WORDS: Word[] = [...WORDS, ...EXTRA_WORDS];
export const LEVELS = [1, 2, 3, 4, 5, 6] as const;

const byHanzi = new Map<string, Word>();
for (const w of ALL_WORDS) if (!byHanzi.has(w.hanzi)) byHanzi.set(w.hanzi, w);

export const lookupWord = (hanzi: string): Word | undefined => byHanzi.get(hanzi);
/**
 * Zeichen, die im Satz anders gelesen werden als in der Wortliste, mit der passenden Bedeutung (tools/lesarten.txt):
 * 只 ist in der Liste zhǐ „nur“, in 一只猫 aber zhī, das Zählwort für Tiere.
 */
const READINGS = new Map(textsJson.readings.map(([w, p, de]) => [`${w} ${p}`, de]));
/** Bedeutung, die nur an dieser Stelle gilt: eigene Erklärung im Text oder passende Lesart. Sonst gilt die Wortliste. */
export const glossOf = (t: TextToken): string | undefined => t.g ?? (t.name ? undefined : READINGS.get(`${t.w} ${t.p}`));
/** Eigene Wörter (alles in der Wiederholung), alphabetisch nach Pinyin, auch solche außerhalb der HSK-Liste. */
export const myWords = (cards: Record<string, unknown>): Word[] =>
  byPinyin(Object.keys(cards).map((h) => byHanzi.get(h)).filter((w): w is Word => !!w));
export const themeById = (id: string): Theme | undefined => THEMES.find((t) => t.id === id) ?? STORY_THEMES.find((t) => t.id === id);
export const textById = (id: string): ReadingText | undefined => TEXTS.find((t) => t.id === id);

/** Stufen, für die es schon Lesetexte gibt. */
export const levelsWithTexts = (): number[] => [...new Set(TEXTS.map((t) => t.level))].sort();

/** Kurze Bedeutung: Einträge wie "(dialect) …" oder "(coll.) …" nach hinten, höchstens n Teile. */
export function shortMeaning(meaning: string, n = 2): string {
  const parts = meaning.split('; ').map((p) => p.trim()).filter(Boolean);
  const plain = parts.filter((p) => !/^\((dialect|coll\.|old|archaic|literary|Tw|abbr\.)/i.test(p));
  return (plain.length ? plain : parts).slice(0, n).join('; ');
}

const SEAL_OVERRIDE: Record<string, string> = {
  'h1-zuo-zao-fan': '做', 'h1-da-che': '打',
  'h1-xie-han-zi': '汉', 'h1-xin-tong-xue': '新', 'h2-da-gong': '月', 'h2-qian-bao': '包', 'h2-lan-qiu': '篮',
  'h2-zhong-qiu': '秋', 'h2-xi-yi-ji': '洗', 'h2-zhu-yuan': '住', 'h2-gong-yuan': '春', 'h3-xue-kai-che': '开',
  'h3-tong-xue-hui': '年', 'h3-zhao-gu-ye-ye': '护', 'h3-qu-shang-hai': '飞', 'h3-xue-shu-fa': '笔', 'h3-jia-ban': '加',
  'h4-fang-dong': '房', 'h4-xue-you-yong': '五', 'h4-lao-jie': '街',
  'h5-xia-xiang-qi': '棋', 'h5-ling-yang': '领', 'h5-yan-jiang': '演', 'h5-dai-kuan': '买', 'h5-cai-shi-chang': '菜',
  'h6-mu-xiao': '母', 'h6-wu-ren-che': '无', 'h4-cun-qian': '存',
  'h6-ye-ye-shou-yan': '爷', 'h6-zhi-jiao': '支', 'h6-cha-guan': '茶', 'h6-hu-lian-wang-yi-liao': '网',
  'h6-gu-wan-shi-chang': '逛', 'h6-shou-ji-yi-lai': '放',
  'h1-zao-shang': '早', 'h2-xue-zuo-cai': '饺', 'h2-ba-ba-de-gong-zuo': '工', 'h3-zhao-gong-zuo': '找',
  'h3-gan-mao': '冷', 'h4-zhuang-xiu': '装', 'h4-hui-lao-jia': '乡', 'h4-zhong-zhi-wu': '植',
  'h1-ye-ye-nai-nai': '奶', 'h1-mao-zai-na-li': '猫',
  // Jedes Siegel nur einmal (Test in data.test.ts): bei Gleichstand bekommt der spätere Text ein anderes Zeichen seines Titels.
  'h2-ban-jia': '搬', 'h2-tian-qi': '下', 'h2-wan-hui': '晚', 'h2-kao-shi': '考', 'h3-mi-lu': '迷',
  'h4-wang-shang-gou-wu': '购', 'h4-dang-dao-you': '导', 'h4-shu-jia-da-gong': '暑', 'h4-du-che': '堵', 'h4-ya-teng': '牙',
  'h4-jiao-nai-nai': '教', 'h5-tai-feng': '台', 'h5-nian-ye-fan': '夜', 'h5-bo-wu-guan': '博', 'h5-xue-she-ying': '摄',
  'h5-sheng-dan-jie': '诞', 'h5-yu-mao-qiu': '羽', 'h5-qiu-hun': '求', 'h5-pian-zi': '骗', 'h5-ka-fei-guan': '咖',
  // Sagen: das Tier oder Ding, um das es geht.
  'h2-shou-zhu-dai-tu': '兔', 'h2-hou-zi-lao-yue': '猴', 'h3-jing-di-zhi-wa': '蛙', 'h3-ba-miao-zhu-zhang': '苗',
  'h3-hua-she-tian-zu': '蛇', 'h3-hu-jia-hu-wei': '虎', 'h3-wang-yang-bu-lao': '羊', 'h4-sai-weng-shi-ma': '马',
  'h4-yu-gong-yi-shan': '愚', 'h4-yan-er-dao-ling': '铃', 'h4-zi-xiang-mao-dun': '矛', 'h4-chang-e-ben-yue': '嫦',
  'h5-niu-lang-zhi-nv': '织', 'h5-hua-mu-lan': '兰', 'h5-ye-gong-hao-long': '龙',
};
const SEAL_SKIP = new Set(['了', '的', '吗', '呢', '吧']);
const HAN = /^\p{Script=Han}$/u;

/** Zeichen auf dem Siegel eines Textes: letztes Zeichen des letzten Inhaltsworts im Titel. */
export function sealChar(t: Pick<ReadingText, 'id' | 'title'>): string {
  if (SEAL_OVERRIDE[t.id]) return SEAL_OVERRIDE[t.id];
  const isSealChar = (ch: string) => HAN.test(ch) && !SEAL_SKIP.has(ch);
  const words = t.title.zh.split(' ').filter((w) => [...w].some(isSealChar));
  const last = words[words.length - 1] ?? t.title.zh;
  return [...last].reverse().find(isSealChar) ?? '读';
}

/** Stufe als chinesische Zahl für das Stufen-Siegel (HSK 1 → 一). */
export const levelChar = (level: number): string => '一二三四五六七八九'[level - 1] ?? String(level);

// Nachsprechen: Die Spracherkennung schreibt Zahlen oft als Ziffern (Issue #208). Hier spricht jemand jeden Satz der Geschichten richtig, und das
// Handy schreibt ihn mit Ziffern auf. Dann muss er voll zählen.
import { pinyin } from 'pinyin-pro';
import { describe, expect, it } from 'vitest';
import { TEXTS, textById } from '../data';
import { hanNumber, scoreAttempt } from '../scoring';
import type { Sentence } from '../types';

const DIGIT: Record<string, number> = { 零: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
const UNIT: Record<string, number> = { 十: 10, 百: 100, 千: 1000 };
const N = `[${Object.keys({ ...DIGIT, ...UNIT }).join('')}]+`;

/** 一百零五 → 105, 二零一九 → 2019, 九十万 → 90万, 两万三千 → 23000. 两三 („zwei, drei“) bleibt stehen. */
function digits(zh: string): string {
  const [front, rest] = zh.split('万');
  if (rest) return String(Number(digits(front)) * 10000 + Number(digits(rest)));
  if (rest === '') return `${digits(front)}万`;
  if (/^(两三|三四|四五|五六|六七|七八|八九)$/.test(zh)) return zh;
  if (!/[十百千]/.test(zh)) return [...zh].map((c) => DIGIT[c]).join('');
  let sum = 0, n: number | null = null;
  for (const c of zh) if (c in UNIT) { sum += (n ?? 1) * UNIT[c]; n = null; } else n = DIGIT[c];
  return String(sum + (n ?? 0));
}
/** Nur die Zahlen als Ziffern: „8点半“, „百分之30“. */
const plain = (zh: string) => zh.replace(new RegExp(`${N}(万(${N})?)?`, 'g'), digits);
/** So knapp wie möglich: „8:30“, „2:55“, „30%“, „-25°C“, „49.5“, „2:1“. */
const short = (zh: string) => plain(zh
  .replace(new RegExp(`(${N})点(?:(半|整|[一三]刻)|(${N})分|(${N.slice(0, -1)}{2,}))`, 'g'), (_, h, name, ...m) =>
    `${digits(h)}:${name ? { 半: '30', 整: '00', 一刻: '15', 三刻: '45' }[name as string] : digits(m[0] ?? m[1]).padStart(2, '0')}`)
  .replace(new RegExp(`百分之(${N})`, 'g'), (_, n) => `${digits(n)}%`)
  .replace(new RegExp(`(零下)?(${N})度`, 'g'), (_, minus, n) => `${minus ? '-' : ''}${digits(n)}°C`)
  .replace(new RegExp(`(${N})点([一二三四五六七八九])(?![点到滴])`, 'g'), (_, a, b) => `${digits(a)}.${digits(b)}`)
  .replace(new RegExp(`(${N})比(${N})`, 'g'), (_, a, b) => `${digits(a)}:${digits(b)}`));

const written = (s: Sentence) => s.words.map((w) => w.w).join('');
const sentence = (zh: string) => ({ words: [...zh].map((w) => (/\p{Script=Han}/u.test(w) ? { w, p: pinyin(w) } : { w })) }) as Sentence;
const percent = (said: string, heard: string) => scoreAttempt(sentence(said), heard).percent;

describe('Zahlen beim Nachsprechen', () => {
  it('jeder richtig gesprochene Satz zählt voll, auch wenn das Handy ihn mit Ziffern schreibt', () => {
    const cases = TEXTS.flatMap((t) => t.sentences.flatMap((s) => [plain, short].map((write) => ({ id: t.id, s, heard: write(written(s)) }))))
      .filter(({ s, heard }) => heard !== written(s));
    expect(cases.length).toBeGreaterThan(1200);
    expect(cases.filter(({ s, heard }) => scoreAttempt(s, heard).percent < 100).map(({ id, heard }) => `${id}: ${heard}`)).toEqual([]);
  });

  it.each([
    ['八点半', '8:30'], ['八点三十', '8:30'], ['两点五十五分', '2:55'], ['八点零五分', '8：05'], ['八点五分', '8:05'], ['十二点一刻', '12:15'], ['九点三刻', '9:45'],
    ['八点', '8:00'], ['八点整', '8:00'], ['八点钟', '8:00'], ['二比一', '2:1'], ['三比零', '3:0'], ['四十九点五', '49.5'], ['两点五', '2.5'],
    ['百分之三十', '30%'], ['百分之九十九点九', '99.9 %'], ['零下二十五度', '-25°C'], ['零下五度', '−5℃'], ['负三', '-3'],
    ['二零零八年', '2008年'], ['两个人', '2个人'], ['二楼', '2楼'], ['十二个', '12个'], ['两百块', '200块'], ['二百块', '200块'], ['两千二百', '2200'], ['两千两百', '2200'],
    ['两万人', '2万人'], ['第二天八点，我买了两个', '第2天8点，我买了2个'], ['二零一二年十月，两岁的猫', '2012年10月，2岁的猫'],
    ['我的电话是八二零六五七六四', '我的电话是82065764'], ['你好', '你好'],
  ])('%s gilt als richtig, wenn das Handy „%s“ schreibt', (said, heard) => expect(percent(said, heard)).toBe(100));

  it('eine andere Zahl bleibt falsch', () => {
    for (const [said, heard] of [['三个人', '4个人'], ['八点半', '8:20'], ['九点半', '8:30'], ['百分之三十', '40%'], ['两百块', '300块']]) {
      expect(percent(said, heard), heard).toBeLessThan(100);
    }
  });

  it('schreibt ganze Zahlen als Zahlwörter', () => {
    const cases: [number, string][] = [[0, '零'], [3, '三'], [10, '十'], [25, '二十五'], [105, '一百零五'], [110, '一百一十'],
      [1005, '一千零五'], [1500, '一千五百'], [10000, '一万'], [10500, '一万零五百'], [20000, '二万'], [900000, '九十万']];
    for (const [n, zh] of cases) expect(hanNumber(n)).toBe(zh);
  });

  it('„我家有4个人“ ist voll richtig', () => expect(scoreAttempt(textById('h1-wang-jia')!.sentences[1], '我家有4个人').percent).toBe(100));
});

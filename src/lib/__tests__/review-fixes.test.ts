// Regressionstests aus dem Gesamt-Review vom 23.12.2026 (Issue #115).
import { describe, expect, it } from 'vitest';
import { EXTRA_WORDS, lookupWord, meaningOf, myWords, TEXTS, WORDS } from '../data';
import { hanNumber, scoreAttempt, spokenForms } from '../scoring';
import { searchWords } from '../search';
import { dueCount, newCard, starCard, unstarCard } from '../srs';
import { groupTokens, mixQuestion, wordsToReview } from '../textbank';
import { isWord } from '../types';

describe('Wörter der Geschichten', () => {
  it('jedes antippbare Wort hat eine Bedeutung und Pinyin', () => {
    const bad = new Set<string>();
    for (const t of TEXTS) for (const s of t.sentences) for (const w of s.words) {
      if (!isWord(w) || w.name) continue;
      const e = lookupWord(w.w);
      if (!e?.pinyin || !(w.g ?? meaningOf(e))) bad.add(w.w);
    }
    expect([...bad]).toEqual([]);
  });

  it('Wörter außerhalb der HSK-Liste stehen auch in „Meine“', () => {
    const w = EXTRA_WORDS[0].hanzi;
    expect(myWords({ 猫: 1, [w]: 1 }).map((x) => x.hanzi).sort()).toEqual(['猫', w].sort());
  });

  it('Suche nennt HSK-Wörter vor Wörtern außerhalb der Liste', () => {
    expect(searchWords([...EXTRA_WORDS, ...WORDS], 'Tee')[0].hanzi).toBe('茶');
  });

  it('Zahlen und Wochentage gelten bei höheren Stufen nicht als neu', () => {
    const review = TEXTS.filter((t) => t.level >= 4).flatMap(wordsToReview);
    for (const w of ['二十', '五十', '每天', '第一', '星期六']) expect(review).not.toContain(w);
    expect(TEXTS.filter((t) => t.level === 3).flatMap(wordsToReview)).toContain('毛笔字');
  });
});

describe('Quiz', () => {
  it('mischt fest je Frage und behält die richtige Antwort', () => {
    const q = { q: '?', options: ['a', 'b', 'c'], answer: 0 };
    const m = mixQuestion(q, 'x|0');
    expect(m).toEqual(mixQuestion(q, 'x|0'));
    expect(m.options[m.answer]).toBe('a');
    expect([...m.options].sort()).toEqual(['a', 'b', 'c']);
  });

  it('die richtige Antwort steht nicht meist an derselben Stelle', () => {
    const count: Record<number, number> = {};
    let n = 0;
    for (const t of TEXTS) t.questions.forEach((q, i) => { const a = mixQuestion(q, `${t.id}|${i}`).answer; count[a] = (count[a] ?? 0) + 1; n++; });
    expect(Math.max(...Object.values(count)) / n).toBeLessThan(0.45);
  });

  it('die richtige Antwort ist nicht an ihrer Länge zu erkennen', () => {
    // Aus Versehen gerät sie leicht am genauesten und damit am längsten. Reiner Zufall wären bei drei Möglichkeiten 33 %.
    const longest = (level?: number) => {
      const all = TEXTS.filter((t) => !level || t.level === level).flatMap((t) => t.questions);
      return all.filter((q) => q.options.every((o, i) => i === q.answer || o.length < q.options[q.answer].length)).length / all.length;
    };
    expect(longest()).toBeLessThan(0.4);
    for (const level of [1, 2, 3, 4, 5, 6]) expect(longest(level), `HSK ${level}`).toBeLessThan(0.45);
  });
});

describe('Zahlen aus der Spracherkennung', () => {
  it('schreibt Ziffern als Zahlwörter', () => {
    const cases: [number, string][] = [[0, '零'], [3, '三'], [10, '十'], [25, '二十五'], [105, '一百零五'], [110, '一百一十'],
      [1005, '一千零五'], [1500, '一千五百'], [10000, '一万'], [10500, '一万零五百'], [20000, '二万'], [900000, '九十万']];
    for (const [n, zh] of cases) expect(hanNumber(n)).toBe(zh);
    expect(spokenForms('2008年')).toContain('二零零八年');
    expect(spokenForms('2个人')).toContain('两个人');
    expect(spokenForms('200块')).toContain('两百块');
    expect(spokenForms('8:30')).toContain('八点三十');
    expect(spokenForms('30%')).toContain('百分之三十');
    expect(spokenForms('你好')).toEqual(['你好']);
  });

  it('„我家有4个人“ ist voll richtig', () => {
    const s = TEXTS.find((t) => t.id === 'h1-wang-jia')!.sentences[1];
    expect(scoreAttempt(s, '我家有4个人').percent).toBe(100);
  });
});

describe('Stern', () => {
  it('nimmt nur Karten weg, die er selbst angelegt hat', () => {
    expect(unstarCard(starCard(undefined, '猫'))).toBeUndefined();
    const story = newCard('猫', 'h1-wang-jia');
    expect(unstarCard(starCard(story, '猫'))).toBe(story);
  });

  it('gerade gemerkte Wörter zählen sofort als fällig', () => {
    expect(dueCount({ 猫: newCard('猫') }, new Date(Date.now() - 60_000))).toBe(1);
  });
});

it('Satzzeichen bleiben am Wort davor', () => {
  const g = groupTokens([{ w: '好', p: 'hǎo' }, { w: '，' }, { w: '我', p: 'wǒ' }]);
  expect(g.map((x) => x.map((t) => t.w).join(''))).toEqual(['好，', '我']);
  const quote = groupTokens([{ w: '说', p: 'shuō' }, { w: '：' }, { w: '“' }, { w: '你好', p: 'nǐhǎo' }, { w: '！' }, { w: '”' }, { w: '她', p: 'tā' }]);
  expect(quote.map((x) => x.map((t) => t.w).join(''))).toEqual(['说：', '“你好！”', '她']);
});

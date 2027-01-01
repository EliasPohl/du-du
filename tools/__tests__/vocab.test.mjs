import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { distinct } from '../bedeutung.mjs';

const { words } = JSON.parse(readFileSync(new URL('../../assets/data/vocab.json', import.meta.url), 'utf8'));
const get = (h) => words.find((w) => w[0] === h);

describe('Wörterbuch-Lesarten', () => {
  it('nimmt die übliche Lesart, nicht Eigennamen oder seltene', () => {
    expect(get('读')[1]).toBe('dú');
    expect(get('听')[1]).toBe('tīng');
    expect(get('说')[1]).toBe('shuō');
    expect(get('成功')[1]).toBe('chéng gōng');
    expect(get('结果')[1]).toBe('jié guǒ');
    expect(get('只')[1]).toBe('zhǐ');
  });

  it('Partikeln sind neutral', () => {
    for (const [h, p] of [['了', 'le'], ['的', 'de'], ['吗', 'ma'], ['着', 'zhe']]) expect(get(h)[1]).toBe(p);
  });

  it('erklärt jedes Wort auf Deutsch, kurz und ohne Kürzel aus dem Wörterbuch', () => {
    expect(words.filter((w) => !w[5] || w[5].length > 75).map((w) => w[0])).toEqual([]);
    expect(words.filter((w) => /ZEW|\[[a-z]+\d\]|etw\.|jmd|\((S|Geo|Int|Adj|Konj|umg)\b|Slang/.test(w[5])).map((w) => `${w[0]} ${w[5]}`)).toEqual([]);
  });

  it('nennt zuerst, was Lernende brauchen', () => {
    for (const [h, de] of [['书', 'Buch'], ['五', 'fünf'], ['跟', 'mit'], ['教室', 'Klassenzimmer'], ['听写', 'Diktat'], ['可怕', 'schrecklich'], ['挣', 'verdienen']])
      expect(get(h)[5].split(/[,; ]/)[0]).toBe(de);
  });

  it('nennt jede Übersetzung nur einmal', () => {
    expect(distinct('Mauer; Wand; Mauer; Wand')).toBe('Mauer; Wand');
    expect(words.filter((w) => [w[2], w[5]].some((t) => distinct(t) !== t)).map((w) => w[0])).toEqual([]);
  });
});

describe('Themen der Wörter', () => {
  const themesOf = (h) => get(h)[4];
  it('ordnet vieldeutige Zeichen richtig ein (früher 的 unter „Zeit“)', () => {
    for (const h of ['的', '了', '是', '就', '吗']) expect(themesOf(h)).toEqual(['grammatik']);
    expect(themesOf('爸爸')).toContain('familie');
    expect(themesOf('吃')).toContain('essen');
    expect(themesOf('今天')).toContain('zeit');
    expect(themesOf('钱')).toContain('einkaufen');
    expect(themesOf('天气')).toContain('natur');
  });

  it('jedes Wort hat ein Thema, und jedes Thema gibt es', async () => {
    const { themes } = JSON.parse(readFileSync(new URL('../../assets/data/vocab.json', import.meta.url), 'utf8'));
    const ids = new Set(themes.map((t) => t.id));
    for (const w of words) {
      expect(w[4].length).toBeGreaterThan(0);
      for (const t of w[4]) expect(ids.has(t)).toBe(true);
    }
  });

  it('die Listen von Hand passen zur Wortliste (keine Tippfehler)', async () => {
    const { manualThemes } = await import('../themes/manual.mjs');
    const { problems } = manualThemes(words.map((w) => ({ hanzi: w[0], level: w[3] })));
    expect(problems).toEqual([]);
  });

  it('auf den unteren Stufen landen nur wenige Wörter in „Weitere Wörter“', () => {
    for (const level of [1, 2]) {
      const atLevel = words.filter((w) => w[3] === level);
      const other = atLevel.filter((w) => w[4].includes('sonstiges')).length;
      expect(other / atLevel.length).toBeLessThan(0.15);
    }
  });
});

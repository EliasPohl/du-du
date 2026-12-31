import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const { texts } = JSON.parse(readFileSync(new URL('../../assets/data/texts.json', import.meta.url), 'utf8'));
const words = texts.flatMap((t) => t.sentences.flatMap((s) => s.words)).filter((w) => w.p);

describe('Pinyin der Lesetexte', () => {
  it('Partikeln stehen im neutralen Ton (地 als Nomen „Feld“, 不了 liǎo und 得了 dé „erhalten“ ausgenommen)', () => {
    const NOUN_DI = new Set(['玉米']);
    const bad = texts.flatMap((t) => t.sentences.flatMap((s) => s.words.filter((w, i) =>
      w.p && ['了', '的', '得', '地', '着', '吗', '呢', '吧'].includes(w.w) && /[āáǎàēéěèīíǐìōóǒòūúǔù]/.test(w.p)
      && !(w.w === '地' && (NOUN_DI.has(s.words[i - 1]?.w) || s.words[i + 1]?.w === '里'))
      && !(w.w === '了' && w.p === 'liǎo' && s.words[i - 1]?.w === '不')
      && !(w.w === '得' && w.p === 'dé' && s.words[i + 1]?.w === '了'))));
    expect(bad.map((w) => `${w.w}/${w.p}`)).toEqual([]);
  });

  it('festgelegte Lesungen aus dem Quelltext kommen an (种|zhòng, 长|zhǎng, 只|zhǐ, 觉|jiào)', () => {
    const t = (id) => texts.find((x) => x.id === id).sentences.flatMap((s) => s.words);
    expect(t('h4-zhong-zhi-wu').filter((w) => w.w === '种').map((w) => w.p)).toEqual(['zhòng', 'zhǒng', 'zhòng']);
    expect(t('h4-zhong-zhi-wu').find((w) => w.w === '长').p).toBe('zhǎng');
    expect(t('h4-jian-fei').find((w) => w.w === '只').p).toBe('zhǐ');
    expect(words.filter((w) => w.w === '觉').map((w) => w.p)).toEqual(['jiào']); // 睡不好觉
    expect(words.some((w) => w.w === '吃过')).toBe(false); // 过 nach einem Verb steht für sich: chī guo
    expect(words.some((w) => w.w.includes('|'))).toBe(false);
  });

  it('jede Silbe hat genau ein Zeichen', () => {
    const bad = words.filter((w) => w.p.split(' ').length !== [...w.w].length);
    expect(bad.map((w) => `${w.w}/${w.p}`)).toEqual([]);
  });

  it('一 und 不 folgen dem Ton-Sandhi', () => {
    const p = (w) => words.find((x) => x.w === w)?.p;
    expect(p('一直')).toBe('yì zhí');
    expect(p('一起')).toBe('yì qǐ');
  });
});

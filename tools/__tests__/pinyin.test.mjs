import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const { texts } = JSON.parse(readFileSync(new URL('../../assets/data/texts.json', import.meta.url), 'utf8'));
const words = texts.flatMap((t) => t.sentences.flatMap((s) => s.words)).filter((w) => w.p);

describe('Pinyin der Lesetexte', () => {
  it('Partikeln stehen im neutralen Ton', () => {
    const bad = words.filter((w) => ['了', '的', '得', '地', '着', '吗', '呢', '吧'].includes(w.w) && /[āáǎàēéěèīíǐìōóǒòūúǔù]/.test(w.p));
    expect(bad.map((w) => `${w.w}/${w.p}`)).toEqual([]);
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

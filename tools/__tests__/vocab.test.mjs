import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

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

  it('kaum Wörterbuch-Kürzel in deutschen Bedeutungen', () => {
    expect(words.filter((w) => /ZEW|\[[a-z]+\d\]/.test(w[5])).length).toBeLessThan(20);
  });
});

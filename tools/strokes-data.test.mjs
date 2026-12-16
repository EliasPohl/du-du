// Prüft die erzeugten Strichdaten: jedes Zeichen der Wortliste ist da, Strichzahlen stimmen.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bucketOf } from '../src/lib/strokes-math.ts';

const vocab = JSON.parse(readFileSync('assets/data/vocab.json', 'utf8'));
const bucket = (ch) => JSON.parse(readFileSync(`assets/strokes/b${String(bucketOf(ch)).padStart(2, '0')}.hzs`, 'utf8'));

describe('Strichdaten', () => {
  it('enthalten jedes Schriftzeichen der Wortliste', () => {
    const chars = new Set();
    for (const w of vocab.words) for (const ch of w[0]) if (/\p{Script=Han}/u.test(ch)) chars.add(ch);
    expect([...chars].filter((ch) => !bucket(ch)[ch])).toEqual([]);
  });

  it('haben die richtige Strichzahl', () => {
    for (const [ch, n] of [['一', 1], ['人', 2], ['我', 7], ['读', 10]]) {
      const [strokes, medians] = bucket(ch)[ch];
      expect(strokes, ch).toHaveLength(n);
      expect(medians, ch).toHaveLength(n);
    }
  });
});

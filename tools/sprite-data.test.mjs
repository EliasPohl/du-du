// Wort-Sammeldatei (make-audio.py, build_sprite): jedes Wort der Texte und der HSK-Liste hat einen Ausschnitt,
// lückenlos in der Reihenfolge von tools/audio/words.json, mit Stille dazwischen (WORD_GAP_MS).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const texts = JSON.parse(readFileSync('assets/data/texts.json', 'utf8')).texts;
const vocab = JSON.parse(readFileSync('assets/data/vocab.json', 'utf8')).words;
const words = JSON.parse(readFileSync('tools/audio/words.json', 'utf8'));
const GAP = 250;

describe('Wort-Sammeldatei', () => {
  it('Wortliste für Aufnahmen enthält jedes Wort der Texte und der HSK-Liste genau einmal', () => {
    const keys = words.map(([w]) => w);
    expect(new Set(keys).size).toBe(keys.length);
    const set = new Set(keys);
    for (const [h] of vocab) expect(set.has(h), h).toBe(true);
    for (const t of texts) for (const s of t.sentences) for (const w of s.words) {
      if (typeof w.p === 'string') expect(set.has(w.w), w.w).toBe(true);
    }
    // Zweite Lesarten heißen „只|zhī“: Die Silben gehören zu den Zeichen vor dem Strich.
    for (const [w, p] of words) expect(p.split(' ').length, `${w} ${p}`).toBe([...w.split('|')[0]].length);
  });
  for (const voice of ['f', 'm']) {
    it(`hat jedes Wort lückenlos in Reihenfolge (${voice})`, () => {
      const { at } = JSON.parse(readFileSync(`assets/audio/${voice}/sprite.json`, 'utf8'));
      let pos = GAP;
      for (const [w] of words) {
        expect(at[w], `${voice} ${w}`).toBeDefined();
        expect(at[w][0], `${voice} ${w}`).toBe(pos);
        expect(at[w][1]).toBeGreaterThan(at[w][0]);
        pos = at[w][1] + GAP;
      }
      expect(Object.keys(at).length).toBe(words.length);
    });
  }
});

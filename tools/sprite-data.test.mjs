// Wort-Sammeldatei (make-audio.py, build_sprite): jedes Wort der Texte hat einen Ausschnitt, ohne Überlappung.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const texts = JSON.parse(readFileSync('assets/data/texts.json', 'utf8')).texts;

describe('Wort-Sammeldatei', () => {
  for (const voice of ['f', 'm']) {
    it(`enthält alle Wörter der Texte (${voice}), mit Stille dazwischen`, () => {
      const { at } = JSON.parse(readFileSync(`assets/audio/${voice}/sprite.json`, 'utf8'));
      for (const t of texts) for (const s of t.sentences) for (const w of s.words) {
        if (typeof w.p === 'string') expect(at[w.w], `${voice} ${w.w}`).toBeDefined();
      }
      const ranges = Object.values(at).sort((a, b) => a[0] - b[0]);
      ranges.forEach(([start, end], k) => {
        expect(end).toBeGreaterThan(start);
        if (k > 0) expect(start - ranges[k - 1][1]).toBeGreaterThanOrEqual(240);
      });
    });
  }
});

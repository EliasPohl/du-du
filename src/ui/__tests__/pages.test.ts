import { describe, expect, it } from 'vitest';
import { restingPage } from '../pages';

describe('Umblättern auf dem iPhone', () => {
  it('erkennt, auf welcher Seite die Ansicht steht', () => {
    expect([0, 390, 1170].map((x) => restingPage(x, 390))).toEqual([0, 1, 3]);
    expect(restingPage(389.5, 390)).toBe(1); // beim Runden darf ein Punkt fehlen
  });
  it('erkennt, wenn sie zwischen zwei Seiten hängt', () => {
    expect(restingPage(866, 390)).toBeNull(); // so stand sie am 31.12.2026 nach dem ersten Wischen
    expect(restingPage(5, 390)).toBeNull();
  });
  it('sagt nichts, solange die Breite fehlt', () => {
    expect(restingPage(0, 0)).toBeNull();
  });
});

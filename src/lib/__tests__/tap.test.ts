import { describe, expect, it } from 'vitest';
import { isSecondHalf } from '../tap';

// Wer doppelt tippt, meint einmal (Issue #198).
describe('Zweite Hälfte eines Doppeltipps', () => {
  const first = { at: 5_000_000, x: 200, y: 700 };
  const then = (ms: number, x = 200, y = 700) => isSecondHalf(first, { at: first.at + ms, x, y });

  it('gleich danach an derselben Stelle gehört er noch zum ersten', () => {
    expect([0, 80, 150, 250, 340].map((ms) => then(ms))).toEqual([true, true, true, true, true]);
    expect(then(150, 212, 691)).toBe(true); // Der Finger rutscht ein wenig
  });
  it('später oder auf dem Knopf daneben ist er ein eigener', () => {
    expect([360, 500, 3000].map((ms) => then(ms))).toEqual([false, false, false]);
    expect([then(150, 248), then(150, 200, 748)]).toEqual([false, false]);
  });
  it('ohne Stelle (Tastatur, Vorlesefunktion) und beim allerersten Tipp zählt jeder', () => {
    expect(then(150, NaN, NaN)).toBe(false);
    expect(isSecondHalf({ at: first.at, x: NaN, y: NaN }, { at: first.at + 1, x: NaN, y: NaN })).toBe(false);
    expect(isSecondHalf(undefined, first)).toBe(false);
  });
  it('eine Uhr, die neu anfängt, sperrt keinen Knopf', () => {
    expect(isSecondHalf(first, { at: 12, x: 200, y: 700 })).toBe(false);
  });
});

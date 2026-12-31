import { describe, expect, it } from 'vitest';
import { isLargeText, layoutFor, lineHeightFor, roomBelow, sectionOf, shortcutKey } from '../layout';

const key = (k: string, o = {}) => ({ key: k, ctrlKey: false, metaKey: false, altKey: false, repeat: false, ...o });
const free = { typing: false, tabbed: false, dialog: false };

describe('Laptop-Ansicht', () => {
  it('gilt nur im Browser und erst ab 1000 px', () => {
    expect(layoutFor(999, true)).toEqual({ wide: false, panel: false });
    expect(layoutFor(1000, true)).toEqual({ wide: true, panel: false });
    expect(layoutFor(1366, true)).toEqual({ wide: true, panel: true });
    expect(layoutFor(1366, false)).toEqual({ wide: false, panel: false });
  });
  it('ordnet Unterseiten dem Menüpunkt zu', () => {
    expect(['/', '/lesson/h1-wang-jia', '/speak/x', '/words', '/review', '/schreiben', '/write', '/me', '/verlauf', '/feedback'].map(sectionOf))
      .toEqual(['/', '/', '/', '/words', '/words', '/schreiben', '/schreiben', '/me', '/me', '/me']);
  });
});

describe('Große Systemschrift', () => {
  // So vergrößert Android 14 bei „doppelt so groß“ (frameworks/base, FontScaleConverterFactory). Dazwischen gerade Linien.
  const steps: [number, number][] = [[8, 16], [10, 20], [12, 24], [14, 26], [18, 30], [20, 34], [24, 36], [30, 38], [100, 100]];
  const toDp = (sp: number) => {
    const i = Math.max(1, steps.findIndex(([from]) => sp <= from));
    const [x0, y0] = steps[i - 1], [x1, y1] = steps[i];
    return y0 + ((sp - x0) / (x1 - x0)) * (y1 - y0);
  };
  it('beginnt beim 1,3-Fachen', () => {
    expect([0.85, 1, 1.15, 1.3, 1.5, 2].map(isLargeText)).toEqual([false, false, false, true, true, true]);
  });
  it('lässt die Zeilen bei normaler Schrift und auf anderen Geräten, wie sie waren', () => {
    expect(lineHeightFor(24, 1.25, 1, true)).toBe(30);
    expect(lineHeightFor(24, 1.25, 2, false)).toBe(30);
    expect(lineHeightFor(34, 1.2, 2, true)).toBe(41);
  });
  it('gibt den Buchstaben auf Android 14 auch bei doppelter Schrift genug Höhe', () => {
    // Figtree braucht das 1,2-Fache der Schriftgröße, sonst fehlen auf „Ü“ die Punkte.
    for (const [size, ratio] of [[13, 1.4], [15, 1.4], [17, 1.4], [20, 1.4], [24, 1.25], [28, 1.25]]) {
      expect(toDp(lineHeightFor(size, ratio, 2, true)) / toDp(size), `${size} sp`).toBeGreaterThanOrEqual(1.2);
    }
    expect(toDp(30) / toDp(24)).toBeLessThan(1.1);
  });
});

describe('Platz über der Leiste des Handys', () => {
  it('bleibt mit Wischgesten, wie er war, und wächst mit drei Tasten', () => {
    expect([0, 24, 34, 48].map((bar) => roomBelow(40, bar))).toEqual([40, 40, 46, 60]);
  });
});

describe('Tastenkürzel', () => {
  it('nennt die Taste', () => {
    expect(shortcutKey(key(' '), free)).toBe('Space');
    expect(shortcutKey(key('A'), free)).toBe('a');
    expect(shortcutKey(key('ArrowLeft'), free)).toBe('ArrowLeft');
  });
  it('schweigt beim Tippen, in Fenstern, mit Strg und beim Gedrückthalten', () => {
    expect(shortcutKey(key('a'), { ...free, typing: true })).toBeNull();
    expect(shortcutKey(key('a'), { ...free, dialog: true })).toBeNull();
    expect(shortcutKey(key('a', { ctrlKey: true }), free)).toBeNull();
    expect(shortcutKey(key(' ', { repeat: true }), free)).toBeNull();
  });
  it('lässt einem mit Tab angesteuerten Knopf die Leertaste', () => {
    expect(shortcutKey(key(' '), { ...free, tabbed: true })).toBeNull();
    expect(shortcutKey(key('ArrowRight'), { ...free, tabbed: true })).toBe('ArrowRight');
  });
});

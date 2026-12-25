import { describe, expect, it } from 'vitest';
import { layoutFor, sectionOf, shortcutKey } from '../layout';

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

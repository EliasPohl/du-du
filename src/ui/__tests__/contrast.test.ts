import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({ useColorScheme: () => 'light' }));
vi.mock('@/lib/store', () => ({ useApp: () => 1 }));
const { dark, light } = await import('../theme');

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

describe.each([['hell', light], ['dunkel', dark]])('Kontrast %s', (_, c) => {
  it.each([
    ['Text auf Papier', c.ink, c.paper, 4.5], ['Text auf Karte', c.ink, c.card, 4.5],
    ['Nebentext auf Papier', c.soft, c.paper, 4.5], ['Nebentext auf Karte', c.soft, c.card, 4.5],
    ['Gold auf Goldgrund', c.gold, c.goldBg, 4.5], ['Jade auf Jadegrund', c.jade, c.jadeBg, 4.5],
    ['Gold auf Karte', c.gold, c.card, 4.5], ['Jade auf Karte', c.jade, c.card, 4.5],
    ['Rot auf Papier', c.red, c.paper, 4.5], ['Rot auf Fläche', c.red, c.card, 4.5], ['Text auf hervorgehoben', c.ink, c.raised, 4.5], ['Papier auf Tusche (gewählter Chip)', c.paper, c.ink, 4.5], ['Knopftext auf Rot (groß, fett)', c.onRed, c.redFill, 3],
  ])('%s', (_n, fg, bg, min) => {
    expect(ratio(fg, bg)).toBeGreaterThanOrEqual(min);
  });
});

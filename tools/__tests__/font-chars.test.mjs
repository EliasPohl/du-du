import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fontChars } from '../font-chars.mjs';

describe('fontChars', () => {
  const chars = fontChars(readFileSync(new URL('../../assets/fonts/Figtree-700.ttf', import.meta.url)));

  it('liest die Zeichen einer Schrift aus', () => {
    for (const c of 'aZäß’') expect(chars.has(c), c).toBe(true);
    for (const c of '读あ') expect(chars.has(c), c).toBe(false);
  });

  it('Figtree hat alle Tonzeichen, auch die nachträglich ergänzten (add-pinyin-letters.py)', () => {
    for (const c of 'āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüĀÁǍÀĒÉĚÈŌÓǑÒ') expect(chars.has(c), c).toBe(true);
  });

  it('meldet eine Datei, die keine Schrift ist', () => {
    expect(() => fontChars(Buffer.alloc(64))).toThrow('cmap');
  });
});

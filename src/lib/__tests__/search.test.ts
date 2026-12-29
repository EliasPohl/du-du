import { describe, expect, it } from 'vitest';
import { WORDS } from '../data';
import { fold, searchWords, withinOne } from '../search';

const top = (q: string, n = 5) => searchWords(WORDS, q).slice(0, n).map((w) => w.hanzi);

describe('Wortsuche', () => {
  it('faltet Töne, Umlaute und Leerzeichen', () => {
    expect(fold('péng you')).toBe('pengyou');
    expect(fold('Grüße')).toBe('grusse');
    expect(fold('nǚ')).toBe('nu');
  });

  it('ein Buchstabe Abstand', () => {
    expect(withinOne('kaze', 'katze')).toBe(true);
    expect(withinOne('katse', 'katze')).toBe(true);
    expect(withinOne('kaatze', 'katze')).toBe(true);
    expect(withinOne('kz', 'katze')).toBe(false);
  });

  it('findet Zeichen, Pinyin und Deutsch', () => {
    expect(top('朋友')[0]).toBe('朋友');
    expect(top('pengyou')).toContain('朋友');
    expect(top('péngyou')).toContain('朋友');
    expect(top('peng you')).toContain('朋友');
    expect(top('Katze')[0]).toBe('猫');
    expect(top('Freund', 8)).toContain('朋友');
  });

  it('zeigt Tippfehler-Treffer nur, wenn sonst nichts passt', () => {
    expect(searchWords(WORDS, 'Katze').map((w) => w.hanzi)).not.toContain('句'); // „Sätze“
  });

  it('verzeiht einen Tippfehler', () => {
    expect(top('Kaze', 3)).toContain('猫');
    expect(searchWords(WORDS, 'Kaze').length).toBeLessThan(8);
    // Englisch nur genau, nicht fehlertolerant: „Kaze“ darf nicht über „gaze“ 目光 finden.
    expect(searchWords(WORDS, 'Kaze').map((w) => w.hanzi)).not.toContain('目光');
    expect(top('Schwster', 10).some((h) => ['姐姐', '妹妹', '姐', '妹'].includes(h))).toBe(true);
  });

  it('leere Suche liefert alles, Unsinn nichts', () => {
    expect(searchWords(WORDS, '  ').length).toBe(WORDS.length);
    expect(searchWords(WORDS, 'xqzvw')).toEqual([]);
  });
});

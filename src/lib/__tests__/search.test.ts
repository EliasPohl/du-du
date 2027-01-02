import { afterEach, describe, expect, it, vi } from 'vitest';
import { WORDS } from '../data';
import { fold, prepareSearch, searchWords, withinOne } from '../search';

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

  it('versteht „v“ für ü, denn so tippt man Pinyin', () => {
    const umlaut = (q: string) => searchWords(WORDS, q).map((w) => w.pinyin);
    for (const q of ['nv', 'lv', 'lvy', 'nvhai']) {
      expect(umlaut(q).length, q).toBeGreaterThan(0);
      expect(umlaut(q).every((p) => /[üǖǘǚǜ]/.test(p)), q).toBe(true); // nicht auch 努力
    }
    expect(top('nver')[0]).toBe('女儿');
    expect(top('lvse')).toEqual(['绿色']);
    expect(top('lve')).toContain('策略');
    expect(top('Vater')[0]).toBe('爸爸'); // ein v mitten im Deutschen stört nicht
  });

  it('versteht Töne als Zahl', () => {
    for (const [q, plain] of [['ni3hao3', 'nihao'], ['Ni3 hao3', 'ni hao'], ['zhong1guo2', 'zhongguo'], ['mao1', 'mao'], ['nv3', 'nv'], ['peng2you5', 'pengyou']]) {
      expect(top(q, 50), q).toEqual(top(plain, 50));
      expect(top(q).length, q).toBeGreaterThan(0);
    }
    expect(top('peng2yo5')).toContain('朋友'); // Tippfehler und Töne zugleich
    expect(top('hsk1')).toEqual([]);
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

describe('Verzeichnis im Voraus', () => {
  afterEach(() => { vi.useRealTimers(); });
  /** Zählt mit, wie oft die Suche ein Wort zerlegt: Nur dabei liest sie sein Pinyin. */
  const counted = () => {
    let reads = 0;
    const words = WORDS.slice(0, 400).map((w) => ({ ...w, get pinyin() { reads++; return w.pinyin; } }));
    return { words, reads: () => reads };
  };

  it('liegt bereit, bevor der erste Buchstabe kommt', () => {
    vi.useFakeTimers();
    const { words, reads } = counted();
    prepareSearch(words);
    expect(reads()).toBe(0);
    vi.runAllTimers();
    expect(reads()).toBe(words.length);
    expect(searchWords(words, 'ma').length).toBeGreaterThan(0);
    expect(reads()).toBe(words.length);
  });

  it('entsteht in Stücken und hört auf, wenn man das Feld verlässt. Den Rest holt die Suche nach', () => {
    vi.useFakeTimers();
    const { words, reads } = counted();
    // Jeder Blick auf die Uhr kostet eine Millisekunde, so ist ein Stück nach wenigen Wörtern voll.
    let now = 0;
    vi.spyOn(Date, 'now').mockImplementation(() => now++);
    const stop = prepareSearch(words);
    vi.advanceTimersToNextTimer();
    const first = reads();
    expect(first).toBeGreaterThan(0);
    expect(first).toBeLessThan(words.length);
    stop();
    vi.runAllTimers();
    expect(reads()).toBe(first);
    searchWords(words, 'ma');
    expect(reads()).toBe(words.length);
    vi.restoreAllMocks();
  });
});

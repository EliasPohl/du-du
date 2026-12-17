import { describe, expect, it } from 'vitest';
import { shortMeaning, TEXTS } from '../data';
import { pickNextText, seededRandom, textThemes, wordsToReview } from '../textbank';
import { currentStreak, nextStreak } from '../days';

describe('pickNextText', () => {
  it('nimmt einen ungelesenen Text der eigenen Stufe', () => {
    const t = pickNextText(TEXTS, { level: 2, read: new Set() });
    expect(t?.level).toBe(2);
  });

  it('fällt auf niedrigere Stufen zurück, wenn es keine Texte gibt', () => {
    const withoutSix = TEXTS.filter((x) => x.level < 6);
    const t = pickNextText(withoutSix, { level: 6, read: new Set() });
    expect(t).not.toBeNull();
    expect(t!.level).toBeLessThan(6);
  });

  it('bevorzugt das gewählte Thema', () => {
    const t = pickNextText(TEXTS, { level: 1, read: new Set(), theme: 'einkaufen' });
    expect(t?.theme).toBe('einkaufen');
  });

  it('wiederholt den ältesten, wenn alles gelesen ist', () => {
    const lvl1 = TEXTS.filter((x) => x.level === 1).map((x) => x.id);
    const t = pickNextText(TEXTS, { level: 1, read: new Set(lvl1) });
    expect(t?.id).toBe(lvl1[0]);
  });
});

describe('Lernserie', () => {
  it('zählt Folgetage hoch und beginnt nach einer Pause neu', () => {
    expect(nextStreak(0, null, '2026-12-24')).toBe(1);
    expect(nextStreak(3, '2026-12-23', '2026-12-24')).toBe(4);
    expect(nextStreak(3, '2026-12-24', '2026-12-24')).toBe(3);
    expect(nextStreak(3, '2026-12-20', '2026-12-24')).toBe(1);
    expect(currentStreak(5, '2026-12-23', '2026-12-24')).toBe(5);
    expect(currentStreak(5, '2026-12-21', '2026-12-24')).toBe(0);
  });
});

describe('Textbank', () => {
  it('jeder Text hat Pinyin für jedes Wort und deutsche Sätze', () => {
    for (const t of TEXTS) {
      expect(t.coverage).toBeGreaterThanOrEqual(90);
      for (const s of t.sentences) {
        expect(s.de.length).toBeGreaterThan(0);
        for (const w of s.words) if (/\p{Script=Han}/u.test(w.w)) expect(w.p).toBeTruthy();
      }
    }
  });
});

describe('shortMeaning', () => {
  it('stellt Dialekt- und Umgangsbedeutungen nach hinten', () => {
    expect(shortMeaning('cat; (dialect) to hide oneself; (coll.) modem')).toBe('cat');
    expect(shortMeaning('a; b; c', 2)).toBe('a; b');
  });
});

describe('wordsToReview', () => {
  it('nimmt neue Wörter der Stufe, aber keine Namen, leichteren Wörter oder Doppelten', () => {
    const t = TEXTS.find((x) => x.id === 'h2-sheng-ri')!;
    const w = wordsToReview(t);
    expect(w).toContain('画');
    expect(w).toContain('惊喜');
    expect(w).not.toContain('王明');
    expect(w).not.toContain('妈妈');
    expect(new Set(w).size).toBe(w.length);
  });
  it('liefert für jeden Text etwas zum Wiederholen', () => {
    for (const t of TEXTS) expect(wordsToReview(t).length, t.id).toBeGreaterThan(0);
  });
});

describe('Startseite: Lektion und Themen', () => {
  it('gleicher Schlüssel, gleiche Lektion (springt nicht beim Neuzeichnen)', () => {
    const pick = (key: string) => pickNextText(TEXTS, { level: 3, read: new Set(), random: seededRandom(key) })?.id;
    expect(pick('2026-12-17|3|-|0')).toBe(pick('2026-12-17|3|-|0'));
    // Anderer Schlüssel (z. B. nächster Tag), andere Zufallsfolge.
    expect(seededRandom('2026-12-17')()).not.toBe(seededRandom('2026-12-18')());
    const r = seededRandom('x');
    for (let i = 0; i < 100; i++) { const v = r(); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1); }
  });

  it('bietet nur Themen an, die es auf der Stufe gibt, und zählt Ungelesenes', () => {
    const themes = textThemes(TEXTS, 2, new Set());
    for (const t of themes) expect(TEXTS.some((x) => x.level === 2 && x.theme === t.id)).toBe(true);
    expect(themes.reduce((n, t) => n + t.total, 0)).toBe(TEXTS.filter((x) => x.level === 2).length);
    const first = TEXTS.find((x) => x.level === 2)!;
    const after = textThemes(TEXTS, 2, new Set([first.id])).find((t) => t.id === first.theme)!;
    expect(after.unread).toBe(after.total - 1);
  });

  it('mit Thema kommt ein Text genau dieses Themas', () => {
    for (const t of textThemes(TEXTS, 4, new Set())) {
      expect(pickNextText(TEXTS, { level: 4, read: new Set(), theme: t.id, random: seededRandom('x') })?.theme).toBe(t.id);
    }
  });
});

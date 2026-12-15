import { describe, expect, it } from 'vitest';
import { TEXTS } from '../data';
import { pickNextText } from '../textbank';
import { currentStreak, nextStreak } from '../days';

describe('pickNextText', () => {
  it('nimmt einen ungelesenen Text der eigenen Stufe', () => {
    const t = pickNextText(TEXTS, { level: 2, read: new Set() });
    expect(t?.level).toBe(2);
  });

  it('fällt auf niedrigere Stufen zurück, wenn es keine Texte gibt', () => {
    const t = pickNextText(TEXTS, { level: 6, read: new Set() });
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

import { shortMeaning } from '../data';
describe('shortMeaning', () => {
  it('stellt Dialekt- und Umgangsbedeutungen nach hinten', () => {
    expect(shortMeaning('cat; (dialect) to hide oneself; (coll.) modem')).toBe('cat');
    expect(shortMeaning('a; b; c', 2)).toBe('a; b');
  });
});

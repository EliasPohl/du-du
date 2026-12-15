import { describe, expect, it } from 'vitest';
import {
  levelsWithTexts, lookupWord, meaningOf, textById, themeById, THEMES, WORDS,
} from '../data';
import { currentStreak, dayKey, nextStreak } from '../days';
import { feedback, scoreAttempt } from '../scoring';
import { TEXTS } from '../data';

describe('Datenzugriff', () => {
  it('findet Wörter, Themen und Texte', () => {
    expect(lookupWord('猫')?.level).toBe(2);
    expect(lookupWord('不存在的词')).toBeUndefined();
    expect(themeById(THEMES[0].id)?.label).toBeTruthy();
    expect(themeById('gibt-es-nicht')).toBeUndefined();
    expect(textById(TEXTS[0].id)?.title.zh).toBeTruthy();
    expect(textById('nope')).toBeUndefined();
  });

  it('liefert Stufen mit Texten aufsteigend', () => {
    const l = levelsWithTexts();
    expect(l).toEqual([...l].sort());
    expect(l[0]).toBe(1);
  });

  it('zeigt Deutsch, sonst gekürztes Englisch', () => {
    const w = lookupWord('猫')!;
    expect(meaningOf(w)).toBe(w.de);
    expect(meaningOf({ ...w, de: '', meaning: 'a; b; c' })).toBe('a; b');
    expect(WORDS.every((x) => typeof x.de === 'string')).toBe(true);
  });
});

describe('Tage', () => {
  it('formatiert den Tag lokal mit führenden Nullen', () => {
    expect(dayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(dayKey()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('zählt die Serie über Monatsgrenzen', () => {
    expect(nextStreak(4, '2026-11-30', '2026-12-01')).toBe(5);
    expect(nextStreak(0, '2026-12-01', '2026-12-01')).toBe(1);
    expect(currentStreak(3, null, '2026-12-01')).toBe(0);
  });
});

describe('Rückmeldung', () => {
  const s = TEXTS[0].sentences[0];
  it('lobt bei fehlerfreiem Sprechen', () => {
    const full = s.words.map((t) => t.w).join('');
    expect(feedback(scoreAttempt(s, full)).title).toBe('Sehr gut!');
  });
  it('bittet um lauteres Sprechen, wenn wenig ankam', () => {
    expect(feedback(scoreAttempt(s, '')).title).toBe('Nochmal?');
  });
});

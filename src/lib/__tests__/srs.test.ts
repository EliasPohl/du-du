import { describe, expect, it } from 'vitest';
import { dueCards, isDue, newCard, review, wordStatus } from '../srs';

describe('FSRS-Wiederholung', () => {
  const t0 = new Date('2026-12-20T10:00:00Z');

  it('neue Karte ist sofort fällig', () => {
    expect(isDue(newCard('猫', undefined, t0), t0)).toBe(true);
  });

  it('„Gewusst“ schiebt die Karte in die Zukunft, „Nochmal“ kaum', () => {
    const c = newCard('猫', undefined, t0);
    const good = review(c, true, t0);
    const again = review(c, false, t0);
    expect(new Date(good.card.due).getTime()).toBeGreaterThan(new Date(again.card.due).getTime());
    expect(wordStatus(good)).toBe('learning');
  });

  it('dueCards sortiert nach Fälligkeit und begrenzt', () => {
    const cards = ['一', '二', '三'].map((h) => newCard(h, undefined, t0));
    expect(dueCards(cards, t0, 2)).toHaveLength(2);
  });

  it('wiederholtes Wissen macht das Wort irgendwann „bekannt“', () => {
    let c = newCard('猫', undefined, t0);
    let now = t0;
    for (let i = 0; i < 8; i++) {
      c = review(c, true, now);
      now = new Date(c.card.due);
    }
    expect(wordStatus(c)).toBe('known');
  });
});

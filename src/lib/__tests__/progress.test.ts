import { describe, expect, it } from 'vitest';
import { dayLabel, recentDays, tally, tallyByTheme, unspokenSentences } from '../progress';
import { newCard, review } from '../srs';
import type { Word } from '../types';

const w = (hanzi: string, themes: string[]): Word => ({ hanzi, pinyin: '', meaning: '', level: 1, themes, de: '' });
const words = [w('猫', ['natur']), w('狗', ['natur']), w('茶', ['essen']), w('米饭', ['essen', 'natur'])];

describe('Lernstand', () => {
  const t0 = new Date('2026-12-10T10:00:00');
  it('zählt offen, am Lernen und sicher', () => {
    let sure = newCard('猫', undefined, t0);
    // Mehrmals „Gewusst“ in wachsenden Abständen, bis die Stabilität über 21 Tagen liegt.
    let t = t0;
    for (let i = 0; i < 6; i++) { sure = review(sure, true, t); t = new Date(sure.card.due); }
    const cards = { 猫: sure, 茶: newCard('茶', undefined, t0) };
    expect(tally(words, cards)).toEqual({ known: 1, learning: 1, open: 2, total: 4 });
  });

  it('zählt je Thema, ein Wort in mehreren Themen zählt in jedem', () => {
    const by = tallyByTheme(words, { 米饭: newCard('米饭', undefined, t0) });
    expect(by.natur).toEqual({ known: 0, learning: 1, open: 2, total: 3 });
    expect(by.essen).toEqual({ known: 0, learning: 1, open: 1, total: 2 });
  });

  it('Verlauf: neueste Tage zuerst, Wörter nach letzter Übung', () => {
    const a = review(newCard('猫', undefined, t0), true, new Date('2026-12-15T09:00:00'));
    const b = newCard('茶', undefined, new Date('2026-12-16T08:00:00'));
    const c = newCard('狗', undefined, new Date('2026-12-12T08:00:00'));
    const days = recentDays({ 猫: a, 茶: b, 狗: c }, 2);
    expect(days.map((d) => d.day)).toEqual(['2026-12-16', '2026-12-15']);
    expect(days[0].words.map((x) => x.hanzi)).toEqual(['茶']);
  });

  it('Tagesnamen', () => {
    const today = new Date('2026-12-16T12:00:00');
    expect(dayLabel('2026-12-16', today)).toBe('Heute');
    expect(dayLabel('2026-12-15', today)).toBe('Gestern');
    expect(dayLabel('2026-12-14', today)).toBe('Mo., 14. Dez.');
  });
});

describe('Siegel: jeder Satz einmal gesprochen', () => {
  it('meldet nur Sätze ohne Versuch, auch 0 % zählt als gesprochen', () => {
    expect(unspokenSentences('h1-x', 4, { 'h1-x:0': 80, 'h1-x:2': 0, 'h1-y:1': 90 })).toEqual([1, 3]);
    expect(unspokenSentences('h1-x', 2, { 'h1-x:0': 10, 'h1-x:1': 100 })).toEqual([]);
  });
});

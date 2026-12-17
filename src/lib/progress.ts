import { wordStatus, type WordCard } from './srs';
import type { Word } from './types';

/** Stand einer Wortmenge: sicher (FSRS-Stabilität ≥ 21 Tage), am Lernen (in der Wiederholung), offen (noch nie gelernt). */
export interface Tally { known: number; learning: number; open: number; total: number }

export const emptyTally = (): Tally => ({ known: 0, learning: 0, open: 0, total: 0 });

export function tally(words: readonly Word[], cards: Record<string, WordCard>): Tally {
  const t = emptyTally();
  for (const w of words) add(t, wordStatus(cards[w.hanzi]));
  return t;
}

/** Stand je Thema in einem Durchgang (ein Wort kann mehreren Themen angehören). */
export function tallyByTheme(words: readonly Word[], cards: Record<string, WordCard>): Record<string, Tally> {
  const out: Record<string, Tally> = {};
  for (const w of words) {
    const st = wordStatus(cards[w.hanzi]);
    for (const th of w.themes) add((out[th] ??= emptyTally()), st);
  }
  return out;
}

function add(t: Tally, st: 'new' | 'learning' | 'known') {
  t.total++;
  if (st === 'known') t.known++;
  else if (st === 'learning') t.learning++;
  else t.open++;
}

export interface Day { day: string; words: { hanzi: string; status: 'learning' | 'known' }[] }

/**
 * Verlauf: Wörter nach dem Tag, an dem sie zuletzt geübt oder neu dazugekommen sind, neueste zuerst.
 * FSRS speichert je Karte nur die letzte Wiederholung, darum zeigt jeder Tag die Wörter, die dort zuletzt dran waren.
 */
export function recentDays(cards: Record<string, WordCard>, maxDays = 5, dayOf = localDay): Day[] {
  const byDay = new Map<string, Day['words']>();
  const sorted = Object.values(cards)
    .map((c) => ({ c, t: new Date(c.card.last_review ?? c.card.due).getTime() }))
    .sort((a, b) => b.t - a.t);
  for (const { c, t } of sorted) {
    const d = dayOf(new Date(t));
    if (!byDay.has(d)) { if (byDay.size >= maxDays) break; byDay.set(d, []); }
    const st = wordStatus(c);
    byDay.get(d)!.push({ hanzi: c.hanzi, status: st === 'known' ? 'known' : 'learning' });
  }
  return [...byDay].map(([day, words]) => ({ day, words }));
}

function localDay(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** „Heute“, „Gestern“ oder „Mo., 14. Dez.“ */
export function dayLabel(day: string, today = new Date()): string {
  const [y, m, d] = day.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const diff = Math.round((t0.getTime() - date.getTime()) / 86_400_000);
  if (diff === 0) return 'Heute';
  if (diff === 1) return 'Gestern';
  const wd = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'][date.getDay()];
  const mo = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'][date.getMonth()];
  return `${wd}, ${d}. ${mo}`;
}

/**
 * Sätze eines Textes, die noch nie nachgesprochen wurden (Index ab 0). Für das Siegel muss jeder Satz einmal
 * gesprochen sein, egal wie gut (Elias, 17.12.2026). Grundlage sind die Bestwerte „textId:satz“ im Speicher.
 */
export function unspokenSentences(textId: string, count: number, bestScores: Record<string, number>): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) if (bestScores[`${textId}:${i}`] === undefined) out.push(i);
  return out;
}

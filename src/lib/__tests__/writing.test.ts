/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { bucketOf, unpack } from '../strokes-math';
import { matchesLater, matchStroke, pickWords, resample, toCharSpace, type Pt } from '../writing';

function strokesOf(ch: string) {
  const file = `assets/strokes/b${String(bucketOf(ch)).padStart(2, '0')}.hzs`;
  return unpack(JSON.parse(readFileSync(file, 'utf8'))[ch]);
}

/** Wie ein Mensch zieht: viele Punkte entlang der Mittellinie, leicht verwackelt und versetzt. */
function draw(median: Pt[], { shift = [0, 0] as Pt, wobble = 15, seed = 1 } = {}): Pt[] {
  let s = seed;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280 - 0.5) * 2;
  return resample(median, 30).map(([x, y]) => [x + shift[0] + rnd() * wobble, y + shift[1] + rnd() * wobble]);
}

describe('Strich prüfen', () => {
  const shi = strokesOf('十');
  const [heng, shu] = shi.medians;

  it('erkennt einen sauber gezogenen Strich', () => {
    expect(matchStroke(draw(heng), heng).ok).toBe(true);
    expect(matchStroke(draw(shu), shu).ok).toBe(true);
  });

  it('verzeiht leichtes Versetzen und Wackeln', () => {
    expect(matchStroke(draw(heng, { shift: [60, -50], wobble: 30 }), heng).ok).toBe(true);
  });

  it('lehnt die falsche Richtung ab', () => {
    const r = matchStroke(draw([...heng].reverse()), heng);
    expect(r).toEqual({ ok: false, reason: 'richtung' });
  });

  it('lehnt einen anderen Strich ab und erkennt ihn als später dran', () => {
    expect(matchStroke(draw(shu), heng).ok).toBe(false);
    expect(matchesLater(draw(shu), shi.medians, 0)).toBe(1);
  });

  it('lehnt zu kurze Striche ab', () => {
    expect(matchStroke([heng[0], [heng[0][0] + 5, heng[0][1]]], heng)).toEqual({ ok: false, reason: 'kurz' });
  });

  it('prüft jeden Strich mehrstrichiger Zeichen in Reihenfolge', () => {
    for (const ch of ['口', '人', '我', '学']) {
      const { medians } = strokesOf(ch);
      medians.forEach((m, k) => expect(matchStroke(draw(m, { seed: k + 3 }), m).ok, `${ch} Strich ${k + 1}`).toBe(true));
    }
  });

  it('rechnet Bildschirm-Punkte ins Raster der Strichdaten um', () => {
    expect(toCharSpace(0, 0, 300)).toEqual([0, 900]);
    expect(toCharSpace(300, 300, 300)).toEqual([1024, -124]);
  });
});

describe('Wörter für eine Runde', () => {
  const vocab = [
    { hanzi: '我', level: 1 }, { hanzi: '你', level: 1 }, { hanzi: '好', level: 1 }, { hanzi: '学习', level: 1 },
    { hanzi: '旅游', level: 2 }, { hanzi: '经验', level: 3 },
  ];

  it('nimmt zuerst Wörter aus der Wiederholung, dann neue der Stufe', () => {
    const w = pickWords({ level: 1, vocab, learning: ['学习', '旅游'], written: {}, count: 4 });
    expect(w[0]).toBe('学习');
    expect(w).toContain('我');
    expect(w).not.toContain('旅游');
    expect(w).toHaveLength(4);
  });

  it('lässt oft Geschriebenes weg und wiederholt nichts doppelt', () => {
    const w = pickWords({ level: 1, vocab, learning: ['我'], written: { 我: 5, 你: 1 }, count: 3 });
    expect(new Set(w).size).toBe(w.length);
    expect(w.slice(0, 2)).toEqual(['好', '学习']);
  });
});

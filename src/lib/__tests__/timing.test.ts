import { describe, expect, it } from 'vitest';
import { SENTENCE_TIMING } from '../audio-timing';
import { TEXTS } from '../data';
import { SLOW_GAP_MS, SLOW_MS, SLOW_TEMPO } from '../audio-slow-ms';
import { parseTiming, slowFileRate, slowPlaybackRate, slowRange, wordAt } from '../timing';

describe('Mitlesen', () => {
  it('liest Zeitmarken und überspringt Satzzeichen', () => {
    const t = parseTiming('8,24,,52');
    expect(t).toEqual([80, 240, null, 520]);
    expect(wordAt(t, 0)).toBeNull();
    expect(wordAt(t, 100)).toBe(0);
    expect(wordAt(t, 300)).toBe(1);
    expect(wordAt(t, 9999)).toBe(3);
    expect(parseTiming('')).toEqual([]);
  });

  it('spielt „langsam“ mit der Einstellung als Tempo, begrenzt auf 0,5 bis 1', () => {
    expect(slowPlaybackRate(0.7)).toBe(0.7);
    expect(slowPlaybackRate(0.3)).toBe(0.5);
    expect(slowPlaybackRate(1.4)).toBe(1);
  });

  it('spielt die vorab gedehnte Datei bei „Mittel“ unverändert, sonst nur leicht schneller oder langsamer', () => {
    expect(slowFileRate(0.7, 0.7)).toBe(1);
    expect(slowFileRate(0.5, 0.7)).toBeCloseTo(0.714, 3);
    expect(slowFileRate(0.85, 0.7)).toBeCloseTo(1.214, 3);
    expect(slowFileRate(0.1, 0.7)).toBe(0.7);
  });

  it('findet den Bereich eines Satzes in der langsamen Datei', () => {
    expect(slowRange('1000,2000,500', 0, 250)).toEqual([250, 1250]);
    expect(slowRange('1000,2000,500', 2, 250)).toEqual([3750, 4250]);
    expect(slowRange('1000', 1, 250)).toBeUndefined();
  });

  it('hat für jeden Text beider Stimmen eine langsame Aufnahme, rund 1/Tempo so lang wie normal', () => {
    for (const voice of ['f', 'm'] as const) {
      for (const text of TEXTS) {
        const ms = SLOW_MS[voice][text.id]?.split(',').map(Number) ?? [];
        expect(ms.length, `${voice} ${text.id}`).toBe(text.sentences.length);
        expect(slowRange(SLOW_MS[voice][text.id], ms.length - 1, SLOW_GAP_MS)![1]).toBeGreaterThan(0);
        // Letzte Zeitmarke jedes Satzes liegt gedehnt noch innerhalb des Satzes.
        text.sentences.forEach((_, i) => {
          const last = Math.max(...parseTiming(SENTENCE_TIMING[voice][`${text.id}/${i}`]).filter((x): x is number => x != null));
          expect(last / SLOW_TEMPO, `${voice} ${text.id}/${i}`).toBeLessThan(ms[i]);
        });
      }
    }
  });

  it('hat für jeden Satz beider Stimmen passende, steigende Zeitmarken', () => {
    for (const voice of ['f', 'm'] as const) {
      for (const text of TEXTS) {
        text.sentences.forEach((s, i) => {
          const e = SENTENCE_TIMING[voice][`${text.id}/${i}`];
          expect(e, `${voice} ${text.id}/${i}`).toBeDefined();
          const t = parseTiming(e);
          expect(t.length).toBe(s.words.length);
          s.words.forEach((w, k) => expect(t[k] === null, `${text.id}/${i} ${w.w}`).toBe(typeof w.p !== 'string'));
          const nums = t.filter((x): x is number => x !== null);
          expect([...nums].sort((a, b) => a - b)).toEqual(nums);
        });
      }
    }
  });

});

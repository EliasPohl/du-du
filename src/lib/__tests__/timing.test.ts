import { describe, expect, it } from 'vitest';
import { SENTENCE_TIMING } from '../audio-timing';
import { TEXTS } from '../data';
import { parseTiming, slowPlaybackRate, wordAt } from '../timing';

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

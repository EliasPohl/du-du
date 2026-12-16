import { describe, expect, it } from 'vitest';
import { BUCKETS, bucketOf, medianLength, medianPath, strokeDuration, timeline, unpack } from './strokes-math';

describe('Strichfolge', () => {
  it('verteilt Zeichen stabil auf die Dateien', () => {
    expect(bucketOf('我')).toBe(bucketOf('我'));
    for (const ch of '我你他读书') {
      expect(bucketOf(ch)).toBeGreaterThanOrEqual(0);
      expect(bucketOf(ch)).toBeLessThan(BUCKETS);
    }
  });

  it('packt Mittellinien aus und baut einen Pfad', () => {
    const s = unpack([['M0 0Z'], [[0, 0, 3, 4, 3, 10]]]);
    expect(s.medians[0]).toEqual([[0, 0], [3, 4], [3, 10]]);
    expect(medianPath(s.medians[0])).toBe('M0 0 L3 4 L3 10');
    expect(medianLength(s.medians[0])).toBe(11);
  });

  it('hält Striche ruhig: nie unter 320 ms, nie über 900 ms', () => {
    expect(strokeDuration(0)).toBe(320);
    expect(strokeDuration(5000)).toBe(900);
    const tl = timeline([100, 2000, 0]);
    expect(tl.starts[0]).toBe(0);
    expect(tl.starts[1]).toBe(tl.durations[0] + 350);
    expect(tl.total).toBe(tl.starts[2] + tl.durations[2]);
    expect(timeline([]).total).toBe(0);
  });

});

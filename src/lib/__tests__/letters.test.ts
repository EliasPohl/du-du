import { describe, expect, it } from 'vitest';
import { chunk, columnsFor, groupByLetter, initialOf } from '../letters';

describe('letters', () => {
  it('Anfangsbuchstabe ohne Ton', () => {
    expect(initialOf('ài')).toBe('A');
    expect(initialOf('Ōuzhōu')).toBe('O');
    expect(initialOf('lǜ sè')).toBe('L');
    expect(initialOf('')).toBe('#');
  });

  it('gruppiert aufeinanderfolgende Wörter', () => {
    const s = groupByLetter([{ pinyin: 'ài' }, { pinyin: 'ān' }, { pinyin: 'bā' }, { pinyin: 'chī' }, { pinyin: 'cài' }]);
    expect(s.map((x) => [x.letter, x.data.length])).toEqual([['A', 2], ['B', 1], ['C', 2]]);
    expect(groupByLetter([])).toEqual([]);
  });

  it('teilt in Reihen', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunk([1, 2], 0)).toEqual([[1], [2]]);
  });

  it('Spalten je Breite', () => {
    expect(columnsFor(320, 92, 10)).toBe(3);
    expect(columnsFor(680, 92, 10)).toBe(6);
    expect(columnsFor(100, 92, 10)).toBe(2);
  });
});

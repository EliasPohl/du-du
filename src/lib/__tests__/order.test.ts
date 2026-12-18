import { describe, expect, it } from 'vitest';
import { WORDS, WORDS_ABC } from '../data';
import { byPinyin, comparePinyin, pinyinKey } from '../order';

const w = (hanzi: string, pinyin: string) => ({ hanzi, pinyin });

describe('Alphabetische Reihenfolge nach Pinyin', () => {
  it('Silben ohne Töne, ü als u0, neutraler Ton als 5', () => {
    expect(pinyinKey('nǚ')).toEqual([{ base: 'nu0', tone: 3 }]);
    expect(pinyinKey('Běi jīng')).toEqual([{ base: 'bei', tone: 3 }, { base: 'jing', tone: 1 }]);
    expect(pinyinKey('de')).toEqual([{ base: 'de', tone: 5 }]);
  });

  it('Silbe für Silbe: erst alle ān-Wörter, dann àn', () => {
    const list = [w('按照', 'àn zhào'), w('按', 'àn'), w('爱心', 'ài xīn'), w('安排', 'ān pái'), w('安', 'ān')];
    expect(byPinyin(list).map((x) => x.hanzi)).toEqual(['爱心', '安', '安排', '按', '按照']);
  });

  it('erst Buchstaben, dann Töne 1 bis 4, neutral zuletzt', () => {
    const list = [w('吗', 'ma'), w('马', 'mǎ'), w('妈', 'mā'), w('骂', 'mà'), w('麻', 'má'), w('爱', 'ài')];
    expect(byPinyin(list).map((x) => x.hanzi)).toEqual(['爱', '妈', '麻', '马', '骂', '吗']);
  });

  it('ü kommt gleich nach u, vor ua', () => {
    expect(comparePinyin(w('路', 'lù'), w('绿', 'lǜ'))).toBeLessThan(0);
    expect(comparePinyin(w('绿', 'lǜ'), w('乱', 'luàn'))).toBeLessThan(0);
  });

  it('ganze Wortliste ist danach geordnet und vollständig', () => {
    const sorted = byPinyin(WORDS);
    expect(sorted).toHaveLength(WORDS.length);
    for (let i = 1; i < sorted.length; i++) expect(comparePinyin(sorted[i - 1], sorted[i])).toBeLessThanOrEqual(0);
    expect(WORDS[0].hanzi).toBe('的');
  });

  it('beim Bauen gespeicherte Reihenfolge (abc.json) passt zur Wortliste', () => {
    // Schlägt fehl, wenn vocab.json neu gebaut wurde, abc.json aber nicht: `npm run content:order`.
    expect(WORDS_ABC.map((x) => x.hanzi)).toEqual(byPinyin(WORDS).map((x) => x.hanzi));
    expect(new Set(WORDS_ABC).size).toBe(WORDS.length);
  });
});

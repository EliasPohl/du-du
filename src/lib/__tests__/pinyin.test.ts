import { describe, expect, it } from 'vitest';
import { joinPinyin } from '../pinyin';

describe('joinPinyin', () => {
  it('schreibt die Silben eines Worts zusammen', () => {
    expect(joinPinyin('jīn tiān')).toBe('jīntiān');
    expect(joinPinyin('yì diǎn r')).toBe('yìdiǎnr');
    expect(joinPinyin('hǎo')).toBe('hǎo');
  });

  it('trennt vor a, o und e mit Apostroph', () => {
    expect(joinPinyin('kě ài')).toBe('kě’ài');
    expect(joinPinyin('nǚ ér')).toBe('nǚ’ér');
    expect(joinPinyin('Tiān ān mén')).toBe('Tiān’ānmén');
    expect(joinPinyin('Xī ān')).toBe('Xī’ān');
    expect(joinPinyin('ān quán')).toBe('ānquán');
  });

  it('lässt Familienname und Vorname getrennt', () => {
    expect(joinPinyin('Wáng Míng')).toBe('Wáng Míng');
    expect(joinPinyin('Xiǎo yuè')).toBe('Xiǎoyuè');
    expect(joinPinyin('Sī mǎ Guāng')).toBe('Sīmǎ Guāng');
    expect(joinPinyin('Cháng é')).toBe('Cháng’é');
  });
});

import { describe, expect, it } from 'vitest';
import { feedback, scoreAttempt } from '../scoring';
import type { Sentence } from '../types';

const s: Sentence = {
  de: 'In meiner Familie sind wir vier Personen.',
  words: [
    { w: '我', p: 'wǒ' }, { w: '家', p: 'jiā' }, { w: '有', p: 'yǒu' }, { w: '四', p: 'sì' },
    { w: '个', p: 'gè' }, { w: '人', p: 'rén' }, { w: '。' },
  ],
};

describe('scoreAttempt', () => {
  it('erkennt einen fehlerfreien Satz', () => {
    const r = scoreAttempt(s, '我家有四个人');
    expect(r.percent).toBe(100);
    expect(r.syllables.every((x) => x.status === 'ok')).toBe(true);
  });

  it('meldet einen Tonfehler, wenn ein Zeichen mit anderem Ton erkannt wird', () => {
    // 是 (shì) statt 四 (sì) ist kein Tonfehler, 十 (shí) auch nicht; 死 (sǐ) ist sì mit falschem Ton.
    const r = scoreAttempt(s, '我家有死个人');
    expect(r.syllables[3].status).toBe('tone');
    expect(r.percent).toBeLessThan(100);
  });

  it('meldet falsche und fehlende Silben', () => {
    const r = scoreAttempt(s, '我有四个');
    expect(r.syllables[1].status).toBe('missing');
    expect(r.syllables[5].status).toBe('missing');
    expect(r.ok).toBe(4);
  });

  it('ignoriert Satzzeichen und zusätzliche Silben', () => {
    const r = scoreAttempt(s, '嗯，我家有四个人。');
    expect(r.percent).toBe(100);
  });

  it('gibt bei leerer Erkennung freundliches Feedback', () => {
    const r = scoreAttempt(s, '');
    expect(r.missing).toBe(6);
    expect(feedback(r).title).toBe('Nochmal?');
  });
});

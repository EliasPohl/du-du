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
    expect(r.syllables[3].percent).toBe(50);
    expect(r.percent).toBe(92); // (5 × 100 + 50) / 6
  });

  it('meldet falsche und fehlende Silben', () => {
    const r = scoreAttempt(s, '我有四个');
    expect(r.syllables[1].status).toBe('missing');
    expect(r.syllables[5].status).toBe('missing');
    expect(r.ok).toBe(4);
  });

  it('gibt einer anderen Silbe 25 %, wenn Anlaut oder Auslaut stimmt, sonst 0 %', () => {
    const of = (heard: string, i: number) => scoreAttempt(s, heard).syllables[i];
    expect(of('我家有是个人', 3)).toMatchObject({ status: 'wrong', percent: 25 }); // sì → shì: Auslaut stimmt
    expect(of('我见有四个人', 1)).toMatchObject({ status: 'wrong', percent: 25 }); // jiā → jiàn: Anlaut stimmt
    expect(of('我家有七个人', 3)).toMatchObject({ status: 'wrong', percent: 0 }); // sì → qī: nur gleich geschrieben
    expect(of('我家有大个人', 3)).toMatchObject({ status: 'wrong', percent: 0 });
  });

  it('Gesamtwert ist der Durchschnitt der Zeichen', () => {
    const r = scoreAttempt(s, '我有死大');
    expect(r.syllables.filter((x) => x.status === 'missing').every((x) => x.percent === 0)).toBe(true);
    expect(r.percent).toBe(Math.round(r.syllables.reduce((a, x) => a + x.percent, 0) / 6));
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

  it('vergleicht mit dem Ton, der über dem Zeichen steht, nicht mit einem geratenen', () => {
    const cat = { de: '', words: [{ w: '一', p: 'yì' }, { w: '只', p: 'zhī' }, { w: '猫', p: 'māo' }] };
    expect(scoreAttempt(cat, '一支猫').percent).toBe(100); // 支 klingt wie 只 zhī
    expect(scoreAttempt(cat, '一纸猫').syllables[1]).toMatchObject({ status: 'tone', percent: 50 });
    const know = { de: '', words: [{ w: '知道', p: 'zhī dao' }, { w: '了', p: 'le' }] };
    expect(scoreAttempt(know, '知道乐').syllables[2]).toMatchObject({ status: 'ok' });
  });
});

import { describe, expect, it } from 'vitest';
import { isLight, isLightInside } from './tonwechsel.mjs';

const light = (s) => {
  const w = s.split(' '), i = w.findIndex((x, k) => k > 0 && (x === '不' || x === '一'));
  return isLight(w[i], w[i - 1], w[i + 1], w[i - 2]);
};

describe('Leichtes 不 und 一', () => {
  it('不 zwischen Verb und Ergebnis ist leicht', () => {
    for (const s of ['听 不 懂', '找 不 到', '去 不 了', '想 不 起来', '说 不 出来', '走 不 动', '学 不 会', '解决 不 了']) expect(light(s), s).toBe(true);
    for (const w of ['听不懂', '受不了', '看不清楚', '想不起来', '起不来', '用不上', '睡不好']) expect(isLightInside(w), w).toBe(true);
  });
  it('不 und 一 zwischen zwei gleichen Zeichen sind leicht', () => {
    for (const s of ['好 不 好', '能 不 能', '愿 不 愿意', '让 一 让', '称 一 称']) expect(light(s), s).toBe(true);
    for (const w of ['是不是', '能不能', '看一看']) expect(isLightInside(w), w).toBe(true);
  });
  it('sonst behält beides seinen Ton', () => {
    for (const s of ['身体 不 好', '收入 不 到', '我 不 会', '怎么 不 开', '听 不 太 懂', '他 说 不 好', '走 一 走走']) expect(light(s), s).toBe(false);
    expect(isLight('一', '块', '块', '一')).toBe(false); // 一 块 一 块: „Stück für Stück“
    for (const w of ['好不容易', '毫不犹豫', '不一定', '不知不觉', '意想不到', '进一步']) expect(isLightInside(w), w).toBe(false);
  });
});

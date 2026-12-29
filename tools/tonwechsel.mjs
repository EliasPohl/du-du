// Wann 不 und 一 leicht gesprochen werden (ohne Ton). Den Wechsel yī, yí, yì und bù, bú macht pinyin-pro in build-texts.mjs.
// So steht es im Lehrplan (受不了 shòubuliǎo, 来不及 láibují), und so spricht man es: 不 zwischen Verb und Ergebnis sowie
// 不 oder 一 zwischen zwei gleichen Zeichen sind nur eine kurze, schwache Silbe.
const RESULT = new RegExp(`^(?:${[
  '[吃喝听看说想找等认记数睡用做走去改帮骗游收受离赶忍来买卖打拿放搬住站坐写读猜算比管跑爬抬关开学治修穿装考决]不了',
  '[听看找等想买喝吃收做走拿]不到', '[睡用找买]不着', '[忍记留站坐受拿管]不住', '[走拿搬吃跑爬抬拉推]不动', '[想买对看坐吃租住]不起',
  '[认说看想听拿做走找写]不出', '[用赶比看考跟说]不上', '[吃住坐放装看听说]不下', '[离打走想分]不开', '[吃喝看写做用说游买读]不完',
  '[听看]不懂', '[听看说数记想分]不清', '[听看]不见', '[看吃住听过]不惯', '[来赶等]不及', '[吃看睡]不够', '[睡做吃写学]不好', '[起回合]不来',
  '吃不饱', '刺不破', '收不回', '学不会',
].join('|')})`);

/**
 * 不 oder 一 als eigenes Wort: Ist es hier leicht? `left` und `right` sind die Wörter davor und danach, `before` steht vor `left`.
 * Leicht: 听 不 懂, 好 不 好, 愿 不 愿意, 让 一 让. Nicht leicht: 身体 不 好 (kein Ergebnis), 一 块 一 块 (hier zählt 一).
 */
export function isLight(w, left = '', right = '', before = '') {
  if (!left || !right) return false;
  if (left.length === 1 && (w === '不' ? right.startsWith(left) : right === left)) return before !== '一';
  return w === '不' && RESULT.test(left.at(-1) + w + right);
}

/** Dasselbe in einem Wort: 听不懂, 是不是, 看不清楚. 不 und 一 stehen dort immer an zweiter Stelle. */
export const isLightInside = (w) => w.length > 2 && (w[1] === '不' || w[1] === '一') && isLight(w[1], w[0], w.slice(2));

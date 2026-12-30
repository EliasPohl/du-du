// Große Systemschrift im Browser nachstellen und Text finden, der nicht passt (Issue #151).
import type { Page } from '@playwright/test';

/** So vergrößert Android 14 bei „doppelt so groß“ (frameworks/base, FontScaleConverterFactory): kleine Schrift mehr als große, dazwischen gerade Linien. */
const DOUBLE = [[8, 16], [10, 20], [12, 24], [14, 26], [18, 30], [20, 34], [24, 36], [30, 38], [100, 100]];

/** Die App hört und zeigt danach dasselbe wie auf einem Handy mit doppelt so großer Schrift. */
export async function doubleFont(page: Page) {
  // Im Browser meldet react-native-web immer die Schriftgröße 1. Bleibt `patched` bei 0, hat sich das Programm geändert und der Test sähe nichts.
  // Nur dort ersetzen: Die eigene Zeichengröße der App heißt auch fontScale und bleibt, wie sie ist.
  const done = { patched: 0 };
  await page.route(/_expo\/static\/js\/.*\.js/, async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/fontScale:1(?=,height:)/g, () => { done.patched++; return 'fontScale:2'; });
    await route.fulfill({ response, body });
  });
  await page.addInitScript((steps) => {
    const bigger = (sp: number) => {
      const i = Math.max(1, steps.findIndex(([from]) => sp <= from)), [x0, y0] = steps[i - 1], [x1, y1] = steps[i];
      return y0 + ((sp - x0) / (x1 - x0)) * (y1 - y0);
    };
    const grow = (el: HTMLElement) => {
      const { style } = el;
      if (!style?.fontSize || style.getPropertyPriority('font-size') === 'important') return;
      // Symbole, Siegel und die Zeichen im Menü wachsen nicht mit, die Wörter im Menü höchstens um 30 % (allowFontScaling, maxFontSizeMultiplier),
      // der Titel in der Kopfzeile auch (titleSize in src/app/_layout.tsx).
      const sign = /^\p{Script=Han}$/u.test(el.textContent!.trim()), menu = el.closest('[role=tab]'), title = el.tagName === 'H1' && style.fontSize === '20px';
      if (/material/i.test(style.fontFamily) || (sign && (menu || el.closest('[aria-hidden=true]')))) return;
      for (const name of ['font-size', 'line-height']) {
        const sp = parseFloat(style.getPropertyValue(name));
        if (sp) style.setProperty(name, `${menu || title ? Math.min(bigger(sp), sp * 1.3) : bigger(sp)}px`, 'important');
      }
    };
    new MutationObserver((list) => {
      for (const m of list) {
        if (m.type === 'attributes') grow(m.target as HTMLElement);
        else for (const n of m.addedNodes) if (n instanceof HTMLElement) { grow(n); n.querySelectorAll<HTMLElement>('[style*="font-size"]').forEach(grow); }
      }
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['style'] });
  }, DOUBLE);
  return done;
}

/** Text, der abgeschnitten ist, über den Rand ragt oder mitten im Wort umbricht. */
export const misfits = (page: Page, scale: number) => page.evaluate((scale) => {
  const out = new Set<string>(), width = document.documentElement.clientWidth;
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const text = texts.currentNode as Text, el = text.parentElement!, style = getComputedStyle(el), box = el.getBoundingClientRect(), short = text.data.trim().slice(0, 50);
    if (!short || box.width < 2 || box.height < 2 || box.right <= 0 || box.left >= width || style.visibility === 'hidden' || style.opacity === '0') continue;
    if (el.closest('[aria-hidden=true],[data-testid=ansage]')) continue;
    // Eine lange chinesische Zeile ist die Vorschau auf eine Geschichte. Sie zeigt absichtlich nur den Anfang.
    if (/^[\p{Script=Han}\p{P}\s\d]{20,}$/u.test(text.data)) continue;

    for (const m of text.data.matchAll(/[\p{Script=Latin}\p{M}]{2,}/gu)) {
      // Adressen dürfen überall umbrechen. Lange Wörter trennt Android bei großer Schrift mit Bindestrich, das kann der Browser hier nicht.
      const word = text.data.slice(0, m.index).match(/\S*$/)![0] + text.data.slice(m.index).match(/^\S*/)![0];
      if (/[./]\w|\u00ad/.test(word) || (scale > 1 && m[0].length > 8)) continue;
      const range = document.createRange();
      range.setStart(text, m.index); range.setEnd(text, m.index + m[0].length);
      if (new Set([...range.getClientRects()].filter((r) => r.width > 0.5).map((r) => Math.round(r.top))).size > 1) out.add(`mitten im Wort umgebrochen: ${m[0]} in „${short}“`);
    }

    // Tasten machen ihren Text auf dem Handy kleiner, bis er passt. Er soll dabei aber nie kleiner als bei normaler Schrift werden.
    const room = el.clientWidth / el.scrollWidth, button = el.closest('[role=button],[role=radio],[role=checkbox]');
    if (style.overflow === 'hidden' && el.scrollWidth > el.clientWidth + 1) { if (!button || room * scale < 0.95) out.add(`abgeschnitten: „${short}“`); continue; }
    const range = document.createRange(); range.selectNodeContents(text);
    const { left, right } = range.getBoundingClientRect();
    if (right > width + 1 || left < -1) out.add(`ragt über den Rand: „${short}“`);
  }
  return [...out];
}, scale);

// Hilfen zum Bedienen der Seiten.
import type { Locator, Page } from '@playwright/test';

/** Zwei Tipps kurz hintereinander auf dieselbe Stelle zählen wie einer (src/lib/tap.ts). Wer an derselben Stelle weitertippt, wartet so lange. */
export const settle = (page: Page) => page.waitForTimeout(400);

/** Tippt mehrmals auf dieselbe Stelle, jeder Tipp zählt für sich. */
export async function clickTimes(what: Locator, times: number) {
  for (let i = 0; i < times; i++) {
    if (i) await settle(what.page());
    await what.click();
  }
}

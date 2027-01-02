// Jemand anders hält den Ton an: ein Anruf, Musik aus einer anderen App, abgezogene Kopfhörer, im Browser die Stopptaste der Tastatur.
// Die App bekommt das nur als „steht jetzt“ mit. Ihre Tasten müssen es zeigen, und der nächste Tipp muss wieder etwas hören lassen.
import { expect, test, type Page } from '@playwright/test';

/** Wartet, bis der Ton wirklich läuft, und hält ihn dann von außen an. */
const cut = async (page: Page) => {
  await page.waitForFunction(() => { const s = (window as { sound?: HTMLMediaElement }).sound; return !!s && !s.paused && s.currentTime > 0; });
  await page.waitForTimeout(300);
  await page.evaluate(() => (window as { sound?: HTMLMediaElement }).sound!.pause());
};

test('Vorlesen: Die Taste steht wieder auf „Weiter vorlesen“, und es geht beim selben Satz weiter', async ({ page }) => {
  await page.addInitScript((s) => {
    if (!localStorage.getItem('dudu.state.v1')) localStorage.setItem('dudu.state.v1', s);
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) { (window as { sound?: HTMLMediaElement }).sound = this; return play.call(this); };
  }, JSON.stringify({ settings: { level: 1, tourSeen: true }, progress: {}, cards: {}, starred: [] }));
  await page.goto('/lesson/h1-wang-jia');
  const spoken = page.getByTestId('spoken-word'), second = page.getByRole('group', { name: /^Satz 2/ }).getByTestId('spoken-word');
  const more = page.getByRole('button', { name: 'Weiter vorlesen' });
  await page.getByRole('button', { name: 'Vorlesen', exact: true }).click();
  await expect(second).toBeVisible({ timeout: 15_000 });
  await cut(page);
  await expect(more).toBeVisible();
  await expect(spoken).toHaveCount(0);
  // Auch nach der Pause zwischen zwei Sätzen bleibt es still.
  await page.waitForTimeout(1000);
  await expect(more).toBeVisible();
  await more.click();
  await expect(second).toBeVisible();

  // Ein einzelner Satz genauso.
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'Satz 2 anhören' }).click();
  await expect(page.getByRole('button', { name: 'Satz 2 stoppen' })).toBeVisible();
  await cut(page);
  await expect(page.getByRole('button', { name: 'Satz 2 anhören' })).toBeVisible();
});

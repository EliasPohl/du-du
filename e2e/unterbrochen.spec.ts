// Jemand anders hält den Ton an: ein Anruf, Musik aus einer anderen App, abgezogene Kopfhörer, im Browser die Stopptaste der Tastatur.
// Die App bekommt das nur als „steht jetzt“ mit. Ihre Tasten müssen es zeigen, und der nächste Tipp muss wieder etwas hören lassen.
import { expect, test, type Page } from '@playwright/test';
import { fakeSpeech, say } from './sprechen';

/** Öffnet eine Seite und merkt sich den Ton, der gerade läuft. */
const start = async (page: Page, path: string) => {
  await page.addInitScript((s) => {
    if (!localStorage.getItem('dudu.state.v1')) localStorage.setItem('dudu.state.v1', s);
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) { (window as { sound?: HTMLMediaElement }).sound = this; return play.call(this); };
  }, JSON.stringify({ settings: { level: 1, tourSeen: true }, progress: {}, cards: {}, starred: [] }));
  await page.goto(path);
};
/** Wartet, bis der Ton wirklich läuft, und hält ihn dann von außen an. */
const cut = async (page: Page) => {
  await page.waitForFunction(() => { const s = (window as { sound?: HTMLMediaElement }).sound; return !!s && !s.paused && s.currentTime > 0; });
  await page.waitForTimeout(300);
  await page.evaluate(() => (window as { sound?: HTMLMediaElement }).sound!.pause());
};

test('Vorlesen: Die Taste steht wieder auf „Weiter vorlesen“, und es geht beim selben Satz weiter', async ({ page }) => {
  await start(page, '/lesson/h1-wang-jia');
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

// Der Feedback-Knopf der Web-Version legt seine Seite über die offene (Issue #209).
test('Feedback öffnen: Niemand liest dort weiter vor, und das Mikrofon hört nicht mehr zu', async ({ page }) => {
  await fakeSpeech(page);
  await start(page, '/lesson/h1-wang-jia');
  const feedback = page.getByTestId('feedback-tab'), field = page.getByTestId('feedback-text');
  const quiet = () => page.evaluate(() => (window as { sound?: HTMLMediaElement }).sound!.paused);
  await page.getByRole('button', { name: 'Vorlesen', exact: true }).click();
  await expect(page.getByTestId('spoken-word')).toBeVisible();
  await feedback.click();
  await expect(field).toBeVisible();
  await expect.poll(quiet).toBe(true);
  await page.waitForTimeout(1500); // länger als die Pause zwischen zwei Sätzen
  expect(await quiet()).toBe(true);
  await page.goBack();
  await expect(page.getByRole('button', { name: 'Vorlesen', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Nachsprechen' }).click();
  await page.getByTestId('mic').click();
  await expect(page.getByText('Ich höre zu')).toBeVisible();
  await feedback.click();
  await expect(field).toBeVisible();
  await say(page, '我叫王明');
  await expect(field).toHaveValue('');
  await page.goBack();
  await expect(page.getByTestId('syllable')).toHaveCount(0);
  await page.getByTestId('mic').click();
  await say(page, '我叫王明');
  await page.evaluate(() => (window as unknown as { __end(): void }).__end());
  await expect(page.getByTestId('syllable').first()).toBeVisible();
});

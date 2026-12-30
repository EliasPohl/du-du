// Wer doppelt tippt, meint einmal (Issue #142). Ein beschäftigtes Handy reicht beide Tipps auf einmal weiter, hier kommen sie darum in
// einem Rutsch: React kann dazwischen nicht neu zeichnen.
import { expect, test, type Page } from '@playwright/test';
import { drawAtOnce } from './striche';

const KEY = 'dudu.state.v1';
const card = (hanzi: string) => ({
  hanzi, card: { due: '2026-01-01T00:00:00Z', stability: 5, difficulty: 5, elapsed_days: 1, scheduled_days: 3, learning_steps: 0, reps: 3, lapses: 0, state: 2, last_review: '2025-12-28T00:00:00Z' },
});
async function start(page: Page, path: string, words: string[] = []) {
  await page.addInitScript(([k, s]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, s); }, [KEY, JSON.stringify({
    settings: { level: 1, tourSeen: true, speech: true }, progress: {}, cards: Object.fromEntries(words.map((w) => [w, card(w)])), starred: [],
  })] as const);
  await page.goto(path);
}
const twice = (el: HTMLElement | SVGElement) => { (el as HTMLElement).click(); (el as HTMLElement).click(); };

test('Doppelt getippt geht eine Geschichte nur einmal auf', async ({ page }) => {
  await start(page, '/');
  const button = page.getByRole('button', { name: 'Lektion starten' });
  await button.evaluate(twice);
  await expect(page.getByTestId('inline-word').first()).toBeVisible();
  await page.getByRole('button', { name: 'Zurück', exact: true }).click();
  await expect(button).toBeVisible();
  await expect(page.getByTestId('inline-word')).toHaveCount(0);
});

test('Ein verspäteter Tipp auf den Bildschirm von vorher tut nichts', async ({ page }) => {
  await start(page, '/');
  const button = page.getByRole('button', { name: 'Lektion starten' });
  const before = (await button.elementHandle())!;
  await button.click();
  await expect(page.getByTestId('inline-word').first()).toBeVisible();
  expect(await before.evaluate((el) => el.isConnected)).toBe(true);
  await before.evaluate((el) => (el as HTMLElement).click());
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Zurück', exact: true }).click();
  await expect(button).toBeVisible();
  await expect(page.getByTestId('inline-word')).toHaveCount(0);
});

// „Gewusst“ steht dort, wo eben noch „Aufdecken“ stand (Issue #151).
test('Wiederholen: Doppelt auf „Aufdecken“ getippt bewertet noch nichts', async ({ page }) => {
  await start(page, '/review', ['猫', '家']);
  const box = (await page.getByRole('button', { name: 'Aufdecken', exact: true }).boundingBox())!;
  await page.mouse.dblclick(box.x + box.width * 0.75, box.y + box.height / 2);
  await expect(page.getByRole('button', { name: 'Gewusst' })).toBeVisible();
  await page.waitForTimeout(350);
  await expect(page.getByText('1 von 2')).toBeVisible();
  await page.getByRole('button', { name: 'Gewusst' }).click();
  await expect(page.getByText('2 von 2')).toBeVisible();
});

test('Wiederholen: Doppelt getippt zählt ein Wort nur einmal', async ({ page }) => {
  await start(page, '/review', ['猫', '家']);
  await page.getByRole('button', { name: 'Aufdecken', exact: true }).click();
  await page.waitForTimeout(350); // sonst zählt es noch zum Tipp auf „Aufdecken“
  await page.getByRole('button', { name: 'Gewusst' }).evaluate(twice);
  await expect(page.getByText('2 von 2')).toBeVisible();
  const cards = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).cards, KEY);
  expect([cards['猫'].card.reps, cards['家'].card.reps].sort()).toEqual([3, 4]);
});

test('Schreiben: Kommen mehrere Striche auf einmal an, zählt trotzdem jeder', async ({ page }) => {
  await start(page, '/write?w=%E5%8D%81'); // 十
  await expect(page.getByTestId('write-message')).toHaveText('Strich 1 von 2');
  // Der erste Strich zuerst von rechts nach links, dann beide richtig
  await drawAtOnce(page, 'write-pad', [[932, 480, 113, 440], [113, 440, 932, 480], [461, 808, 512, -32]]);
  await expect(page.getByText('Ein Fehlversuch')).toBeVisible();
});

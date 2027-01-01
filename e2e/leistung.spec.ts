import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

// Leistung auf schwachen Handys: CPU sechsfach gedrosselt (Chrome DevTools), Budget 3 s bis bedienbar.
// Richtwert, kein Ersatz für ein echtes altes Handy. Siehe wissen/guidelines/app-guidelines-technik.md.
const BUDGET_MS = 3000;
/** Was auf ein Tippen folgt, darf höchstens so lange dauern. */
const QUICK_MS = 1200;

async function slowCpu(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
}

async function onboard(page: Page) {
  await page.goto('/');
  await page.getByText('HSK 1', { exact: true }).click();
  await page.getByText("Los geht's").click();
  await page.getByRole('button', { name: 'Einführung überspringen' }).click();
  await expect(page.getByText('Lektion starten')).toBeVisible();
}

test('Startseite ist auf langsamem Handy schnell bedienbar', async ({ page }) => {
  await onboard(page);
  await slowCpu(page);
  const t0 = Date.now();
  await page.goto('/');
  await expect(page.getByText('Lektion starten')).toBeVisible({ timeout: 15_000 });
  const ms = Date.now() - t0;
  console.log(`Startseite: ${ms} ms`);
  expect(ms).toBeLessThan(BUDGET_MS);
});

test('Wortliste mit 5.000 Wörtern lädt und scrollt auf langsamem Handy', async ({ page }) => {
  await onboard(page);
  await slowCpu(page);
  const t0 = Date.now();
  await page.goto('/words');
  // Übersicht: Stand und Themen-Kacheln (zählt alle Wörter der Stufe je Thema).
  await expect(page.getByRole('button', { name: /^Alle Wörter, / })).toBeVisible({ timeout: 15_000 });
  const ms = Date.now() - t0;
  console.log(`Wortliste, Übersicht: ${ms} ms`);
  expect(ms).toBeLessThan(BUDGET_MS);
  const tList = Date.now();
  await page.getByRole('button', { name: /^Alle Wörter, / }).click();
  await expect(page.getByRole('button', { name: 'Merken', exact: true }).first()).toBeVisible({ timeout: 15_000 });
  const msList = Date.now() - tList;
  console.log(`Wortliste, Liste: ${msList} ms`);
  expect(msList).toBeLessThan(BUDGET_MS);
  const t1 = Date.now();
  await page.mouse.wheel(0, 4000);
  await page.mouse.wheel(0, 4000);
  await expect(page.getByRole('button', { name: 'Merken', exact: true }).first()).toBeVisible();
  console.log(`Scrollen: ${Date.now() - t1} ms`);
});

/** Lernstand nach einem Jahr: 1.500 gemerkte Wörter, jeden Tag andere geübt. */
async function yearOfLearning(page: Page) {
  const { words } = JSON.parse(readFileSync('assets/data/vocab.json', 'utf8')) as { words: [string, string, string, number][] };
  const day = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();
  const cards = Object.fromEntries(words.filter((w) => w[3] >= 1 && w[3] <= 5).slice(0, 1500).map(([hanzi], i) => [hanzi, { hanzi,
    card: { due: day(-1 - (i % 60)), stability: 5 + (i % 50), difficulty: 5, elapsed_days: 1, scheduled_days: 3, learning_steps: 0, reps: 4, lapses: 0, state: 2, last_review: day(1 + (i % 60)) } }]));
  await page.addInitScript(([k, s]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, s); },
    ['dudu.state.v1', JSON.stringify({ settings: { level: 5, tourSeen: true }, progress: {}, cards, starred: [] })] as const);
}

test('Wortsuche hält auf langsamem Handy mit schnellem Tippen mit', async ({ page }) => {
  await yearOfLearning(page);
  await page.goto('/words');
  const field = page.getByLabel('Wörter suchen');
  await expect(field).toBeVisible();
  await slowCpu(page);
  await field.click();
  await page.waitForTimeout(700); // so lange braucht die Tastatur am Handy auch
  const t0 = Date.now();
  await page.keyboard.type('flugzeug');
  await expect(page.getByText('飞机', { exact: true }).first()).toBeVisible();
  const ms = Date.now() - t0;
  console.log(`Wortsuche „flugzeug“: ${ms} ms`);
  expect(ms).toBeLessThan(QUICK_MS);
});

test('Ganzer Verlauf ist nach einem Jahr schnell da und zeigt trotzdem alle Tage', async ({ page }) => {
  await yearOfLearning(page);
  await page.goto('/me');
  const entry = page.getByText('Ganzer Verlauf', { exact: true });
  await expect(entry).toBeVisible();
  await slowCpu(page);
  const t0 = Date.now();
  await entry.click();
  await expect(page.getByText(/^Die Wörter der letzten/)).toBeVisible();
  const ms = Date.now() - t0;
  console.log(`Ganzer Verlauf: ${ms} ms`);
  expect(ms).toBeLessThan(QUICK_MS);
  await expect(page.getByText('25 Wörter', { exact: true }).filter({ visible: true })).toHaveCount(30);
});

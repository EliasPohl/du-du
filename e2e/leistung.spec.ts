import { expect, test, type Page } from '@playwright/test';

// Leistung auf schwachen Handys: CPU sechsfach gedrosselt (Chrome DevTools), Budget 3 s bis bedienbar.
// Richtwert, kein Ersatz für ein echtes altes Handy. Siehe wissen/guidelines/app-guidelines-technik.md.
const BUDGET_MS = 3000;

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

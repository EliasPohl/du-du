import { expect, test, type Page } from '@playwright/test';
import { settle } from './seiten';

// Misst Regeln aus wissen/gestaltung.md: Touch-Ziele ≥ 48 dp, Zurück-Knopf auf Unterseiten.
// Im Pixel-7-Profil entspricht 1 CSS-Pixel einem dp.

async function onboard(page: Page) {
  await page.goto('/');
  await page.getByText('HSK 1', { exact: true }).click();
  await settle(page);
  await page.getByText("Los geht's").click();
  await page.getByRole('button', { name: 'Einführung überspringen' }).click();
  await expect(page.getByText('Lektion starten')).toBeVisible();
}

async function smallTargets(page: Page) {
  await page.waitForTimeout(500);
  return page.evaluate(() => {
    const sel = '[role=button],[role=radio],[role=switch],[role=tab],[role=link],a,input,button';
    return [...document.querySelectorAll<HTMLElement>(sel)]
      .filter((el) => el.offsetParent !== null && el.dataset.testid !== 'inline-word')
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight)
      .filter(({ r }) => r.width < 47.5 || r.height < 47.5)
      .map(({ el, r }) => `${el.getAttribute('aria-label') ?? el.textContent?.slice(0, 30)} (${Math.round(r.width)}×${Math.round(r.height)})`);
  });
}

const screens = ['/', '/lesson/h1-wang-jia', '/speak/h1-wang-jia', '/words', '/review', '/me', '/tour'];

for (const path of screens) {
  test(`Touch-Ziele ≥ 48 dp: ${path}`, async ({ page }) => {
    await onboard(page);
    await page.goto(path);
    expect(await smallTargets(page)).toEqual([]);
  });
}

test('Touch-Ziele ≥ 48 dp: Einstieg', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Wie gut kannst du schon Chinesisch?')).toBeVisible();
  expect(await smallTargets(page)).toEqual([]);
});

for (const path of ['/lesson/h1-wang-jia', '/speak/h1-wang-jia', '/review']) {
  test(`Unterseite hat Zurück-Knopf: ${path}`, async ({ page }) => {
    await onboard(page);
    await page.getByText('Lektion starten').click();
    if (path !== '/lesson/h1-wang-jia') await page.goto(path);
    const back = page.getByRole('button', { name: /zurück|back/i }).first();
    await expect(back).toBeVisible();
    const box = await back.boundingBox();
    expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(44);
  });
}

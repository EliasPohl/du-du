// Alles, womit es weitergeht, ist ohne Rollen zu sehen: auf kleinen und großen Handys und auf Tablets (Issue #151).
// Breite und Höhe ohne Statusleiste und Navigationsleiste. Ab 1000 zeigt der Browser die Laptop-Ansicht, die prüft e2e/laptop.spec.ts.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { settle } from './seiten';
import { fakeSpeech, say } from './sprechen';

const SIZES = [['kleines Handy', 360, 568], ['großes Handy', 412, 846], ['Tablet hochkant', 800, 1280], ['Tablet quer', 960, 600]] as const;
const card = (hanzi: string) => ({
  hanzi, fromText: 'h3-xue-you-yong',
  card: { due: '2026-01-01T00:00:00Z', stability: 5, difficulty: 5, elapsed_days: 1, scheduled_days: 3, learning_steps: 0, reps: 3, lapses: 0, state: 2, last_review: '2025-12-28T00:00:00Z' },
});

/** Ganz im Bild, und nichts anderes liegt darüber. */
async function free(el: Locator) {
  await expect(el).toBeInViewport({ ratio: 1 });
  const covered = await el.evaluate((node) => {
    const r = node.getBoundingClientRect();
    return [[0.5, 0.5], [0.5, 0.05], [0.5, 0.95], [0.05, 0.5], [0.95, 0.5]].filter(([x, y]) => {
      const hit = document.elementFromPoint(r.left + x * r.width, r.top + y * r.height);
      return !hit || !(node.contains(hit) || hit.contains(node));
    });
  });
  expect(covered, 'verdeckte Stellen').toEqual([]);
}
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

for (const [name, width, height] of SIZES) {
  test.describe(`${name}: ${width} × ${height}`, () => {
    test.use({ viewport: { width, height } });
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((s) => localStorage.setItem('dudu.state.v1', s), JSON.stringify({
        settings: { level: 3, tourSeen: true }, progress: {}, cards: { 紧张: card('紧张'), 游泳: card('游泳') }, starred: [],
      }));
    });

    test('Wiederholen: Knöpfe stehen immer im Bild und springen nicht', async ({ page }) => {
      await page.goto('/review');
      const reveal = button(page, 'Aufdecken');
      await free(reveal);
      const { y } = (await reveal.boundingBox())!;
      await reveal.click();
      await expect(page.getByText('In der ersten Stunde ist Xiaoyue furchtbar nervös', { exact: false })).toBeVisible();
      await free(button(page, 'Nochmal'));
      await free(button(page, 'Gewusst'));
      if (height < 1000) expect(Math.abs((await button(page, 'Gewusst').boundingBox())!.y - y)).toBeLessThan(2);
    });

    // Ein Wort mit einem Zeichen, mit zweien und mit dreien, dazu eine Runde mit Fortschritt und Überspringen.
    for (const path of ['/write?w=游', '/write?w=紧张', '/write?w=图书馆', '/write']) {
      test(`Schreiben (${path}): Feld, Hinweis und Knöpfe passen ins Bild`, async ({ page }) => {
        await page.goto(path);
        const pad = page.getByTestId('write-pad');
        await free(pad);
        await free(page.getByTestId('write-message'));
        for (const n of ['Vorführen', 'Von vorn']) await free(button(page, n));
        const box = (await pad.boundingBox())!;
        expect(box.width).toBeCloseTo(box.height, 0);
        expect(box.width).toBeGreaterThanOrEqual(height < 600 ? 170 : 300);
      });
    }

    test('Fenster: Dahinter ist alles dunkel, und Tippen daneben schließt', async ({ page }) => {
      await page.goto('/lesson/h1-wang-jia');
      await page.getByRole('button', { name: /^猫/ }).first().click();
      const sheet = page.getByTestId('word-sheet');
      await expect(sheet).toBeVisible();
      await page.waitForTimeout(400); // bis das Blatt oben ist
      const corner = await sheet.evaluate((node) => {
        let el: Element = node;
        while (getComputedStyle(el).borderTopLeftRadius === '0px') el = el.parentElement!;
        const { left, top } = el.getBoundingClientRect();
        return [left + 2, top + 2];
      });
      const beside = width > 720 ? [8, height - 8] : [8, 8]; // auf dem Handy ist nur darüber Platz
      for (const [x, y] of [corner, beside]) {
        const dark = await page.evaluate(([px, py]) => document.elementsFromPoint(px, py)
          .some((el) => /^rgba\(.*, 0\.45\)$/.test(getComputedStyle(el).backgroundColor)), [x, y]);
        expect.soft(dark, `abgedunkelt bei ${x}, ${y}`).toBe(true);
      }
      await page.mouse.click(beside[0], beside[1]);
      await expect(sheet).toBeHidden({ timeout: 3000 });
    });
  });
}

// Nach dem Sprechen steht das Ergebnis unter dem Satz. Wer bis zum Knopf gerollt ist, soll den nächsten Satz trotzdem von Anfang an sehen.
for (const [name, width, height] of SIZES.slice(0, 2)) {
  test(`Nachsprechen auf ${name === 'kleines Handy' ? 'einem kleinen' : 'einem großen'} Handy: Der nächste Satz beginnt oben`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await fakeSpeech(page);
    await page.addInitScript(() => localStorage.setItem('dudu.state.v1', JSON.stringify({ settings: { level: 6, tourSeen: true }, progress: {}, cards: {}, starred: [] })));
    await page.goto('/speak/h6-zhong-yi');
    for (const n of [1, 2]) {
      await button(page, 'Antippen und sprechen').click();
      await expect(button(page, 'Aufnahme beenden')).toBeVisible();
      await say(page, '马克的腰疼了好几个月');
      await page.evaluate(() => (window as unknown as { __end(): void }).__end());
      await expect(button(page, 'Nächster Satz')).toBeVisible();
      const down = await page.evaluate(() => {
        const el = [...document.querySelectorAll('div')].filter((e) => e.offsetParent && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1).pop();
        if (el) el.scrollTop = 1e5;
        return el?.scrollTop ?? 0;
      });
      expect(down).toBeGreaterThan(50);
      await settle(page);
      await button(page, 'Nächster Satz').click();
      await expect(page.getByText(`Nachsprechen ${n + 1}/8`)).toBeVisible();
      await free(page.getByRole('progressbar', { name: `Satz ${n + 1} von 8` }));
      await settle(page);
    }
  });
}

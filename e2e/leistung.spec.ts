import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { settle } from './seiten';

// Leistung auf schwachen Handys: CPU sechsfach gedrosselt (Chrome DevTools), Budget 3 s bis bedienbar.
// Richtwert, kein Ersatz für ein echtes altes Handy. Siehe wissen/guidelines/app-guidelines-technik.md.
const BUDGET_MS = 3000;
/**
 * Was auf ein Tippen folgt, darf höchstens so lange dauern. Gemessen am 02.01.2027: Wortsuche 430 ms, Verlauf 240 ms. Bevor beides am
 * 01.01.2027 schneller wurde, waren es 1.150 und 750 ms. Der Prüf-Server von GitHub braucht etwa anderthalbmal so lange.
 */
const SEARCH_MS = 900;
const HISTORY_MS = 600;

async function slowCpu(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
}

/**
 * Millisekunden vom Tippen, bis `text` auf dem Bildschirm steht, auf der Seite selbst gemessen. `expect` taugt dafür nicht: Es sieht nur nach
 * 100, 350, 850 und 1.850 ms nach. Dieselbe Seite kam so mal auf 0,8 und mal auf 1,5 Sekunden. Mit `typed` zählt es vom ersten Buchstaben an,
 * bis das ganze Wort im Feld und `text` oben in der Liste steht: Weiter unten taucht das Wort schon nach dem ersten Buchstaben auf.
 */
async function untilSeen(page: Page, text: string, tap: () => Promise<void>, typed = '') {
  await page.evaluate(([text, typed]) => {
    const seen = () => {
      if (typed && (document.activeElement as HTMLInputElement | null)?.value !== typed) return false;
      const all = document.evaluate(`//*[starts-with(text(), "${text}")]`, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
      return Array.from({ length: all.snapshotLength }, (_, i) => (all.snapshotItem(i) as Element).getBoundingClientRect())
        .some((r) => r.width > 0 && r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight / (typed ? 2 : 1));
    };
    Object.assign(window, { seenAfter: new Promise<number>((done) => {
      addEventListener(typed ? 'keydown' : 'pointerdown', (e) => {
        const look = () => { if (seen()) done(Math.round(performance.now() - e.timeStamp)); else requestAnimationFrame(look); };
        look();
      }, { once: true, capture: true });
    }) });
  }, [text, typed] as const);
  await tap();
  return page.evaluate(() => (window as unknown as { seenAfter: Promise<number> }).seenAfter);
}

async function onboard(page: Page) {
  await page.goto('/');
  await page.getByText('HSK 1', { exact: true }).click();
  await settle(page);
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
async function yearOfLearning(page: Page, level = 5) {
  const { words } = JSON.parse(readFileSync('assets/data/vocab.json', 'utf8')) as { words: [string, string, string, number][] };
  const day = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();
  const cards = Object.fromEntries(words.filter((w) => w[3] >= 1 && w[3] <= 5).slice(0, 1500).map(([hanzi], i) => [hanzi, { hanzi,
    card: { due: day(-1 - (i % 60)), stability: 5 + (i % 50), difficulty: 5, elapsed_days: 1, scheduled_days: 3, learning_steps: 0, reps: 4, lapses: 0, state: 2, last_review: day(1 + (i % 60)) } }]));
  await page.addInitScript(([k, s]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, s); },
    ['dudu.state.v1', JSON.stringify({ settings: { level, tourSeen: true }, progress: {}, cards, starred: [] })] as const);
}

test('Wortsuche hält auf langsamem Handy mit schnellem Tippen mit', async ({ page }) => {
  await yearOfLearning(page);
  await page.goto('/words');
  const field = page.getByLabel('Wörter suchen');
  await expect(field).toBeVisible();
  await slowCpu(page);
  await field.click();
  await page.waitForTimeout(700); // so lange braucht die Tastatur am Handy auch
  const ms = await untilSeen(page, '飞机', () => page.keyboard.type('flugzeug'), 'flugzeug');
  console.log(`Wortsuche „flugzeug“: ${ms} ms`);
  expect(ms).toBeLessThan(SEARCH_MS);
});

test('Ganzer Verlauf ist nach einem Jahr schnell da und zeigt trotzdem alle Tage', async ({ page }) => {
  await yearOfLearning(page);
  await page.goto('/me');
  const entry = page.getByText('Ganzer Verlauf', { exact: true });
  // Einmal öffnen und zurück: Am Handy ist der Programmcode der Seite auch schon da.
  await entry.click();
  await expect(page.getByText(/^Die Wörter der letzten/)).toBeVisible();
  await page.goBack();
  await expect(entry).toBeVisible();
  await slowCpu(page);
  const ms = await untilSeen(page, 'Die Wörter der letzten', () => entry.click());
  console.log(`Ganzer Verlauf: ${ms} ms`);
  expect(ms).toBeLessThan(HISTORY_MS);
  await expect(page.getByText('25 Wörter', { exact: true }).filter({ visible: true })).toHaveCount(30);
});

test('Lange Geschichte öffnet sich auf langsamem Handy sofort', async ({ page }) => {
  await yearOfLearning(page, 6);
  await page.goto('/');
  const start = page.getByTestId('start-lesson').filter({ visible: true });
  // Einmal öffnen und zurück: Am Handy ist der Programmcode der Seite auch schon da.
  await start.click();
  await expect(page.getByTestId('inline-word').first()).toBeVisible();
  await page.goBack();
  await expect(start).toBeVisible();
  await slowCpu(page);
  // Auf der Seite selbst gemessen: Der Weg vom Test zum Browser dauert länger als das, worum es geht.
  const ms = await page.evaluate(() => new Promise<number>((done) => {
    const visible = (id: string) => [...document.querySelectorAll<HTMLElement>(`[data-testid=${id}]`)].find((e) => e.getClientRects().length);
    const t0 = performance.now();
    const look = () => { if (visible('inline-word')) done(Math.round(performance.now() - t0)); else requestAnimationFrame(look); };
    visible('start-lesson')?.click();
    requestAnimationFrame(look);
  }));
  console.log(`Lange Geschichte öffnen: ${ms} ms`);
  expect(ms).toBeLessThan(300);
});

test('Beim Vorlesen einer langen Geschichte stockt auf langsamem Handy nichts', async ({ page }) => {
  await yearOfLearning(page, 6);
  await page.goto('/lesson/h6-mu-xiao');
  await expect(page.getByTestId('inline-word').first()).toBeVisible();
  await slowCpu(page);
  await page.getByRole('button', { name: 'Vorlesen', exact: true }).click();
  await expect(page.getByTestId('spoken-word')).toBeVisible();
  // Was länger als 50 ms am Stück dauert, meldet der Browser. Dann hinkt die Markierung der Stimme hinterher.
  const long = await page.evaluate(() => new Promise<number[]>((done) => {
    const found: number[] = [];
    new PerformanceObserver((l) => l.getEntries().forEach((e) => found.push(Math.round(e.duration)))).observe({ type: 'longtask' });
    setTimeout(() => done(found), 6000);
  }));
  console.log(`Sechs Sekunden vorlesen, lange Aufgaben: ${long.length ? long.join(', ') : 'keine'}`);
  await expect(page.getByTestId('spoken-word')).toBeVisible();
  expect(long.length).toBeLessThan(4);
});

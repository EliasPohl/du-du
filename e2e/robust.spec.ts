// Seltene Lagen, an denen die App nicht scheitern darf (Issue #159): Speicher voll oder gesperrt, beim Schreiben liegt die Hand auf.
import { expect, test, type Page } from '@playwright/test';

const KEY = 'dudu.state.v1';
/** Setzt den Lernstand einmal ein, danach gehört er der App. */
async function start(page: Page, path: string) {
  await page.addInitScript(([k, s]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, s); }, [KEY, JSON.stringify({
    settings: { level: 1, tourSeen: true }, progress: {}, cards: {}, starred: [],
  })] as const);
  await page.goto(path);
}
/** Erster Start bis zur Startseite. */
async function begin(page: Page) {
  await page.goto('/');
  await page.getByText('HSK 2', { exact: true }).click();
  await page.getByText('Los geht\'s').click();
  await page.getByRole('button', { name: 'Einführung überspringen' }).click();
  await expect(page.getByRole('button', { name: 'Lektion starten' })).toBeVisible();
}

test('Voller Speicher: Die App läuft weiter und speichert alles nach, sobald wieder Platz ist', async ({ page }) => {
  await page.addInitScript(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (!(window as { room?: boolean }).room) throw new DOMException('voll', 'QuotaExceededError');
      set.call(this, k, v);
    };
  });
  await begin(page);
  expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBeNull();
  await page.evaluate(() => { (window as { room?: boolean }).room = true; });
  await page.getByRole('button', { name: 'Lektion starten' }).click();
  await page.getByTestId('inline-word').first().click();
  await page.getByRole('button', { name: 'Merken', exact: true }).click();
  const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), KEY);
  expect(saved.settings).toMatchObject({ level: 2, tourSeen: true });
  expect(saved.starred).toHaveLength(1);
});

test('Gesperrter Speicher: Die Seite geht trotzdem auf', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('gesperrt', 'SecurityError'); } }));
  await begin(page);
  await page.getByRole('button', { name: 'Lektion starten' }).click();
  await expect(page.getByTestId('inline-word').first()).toBeVisible();
});

/** Mehrere Berührungen zugleich, wie sie ein Tablet meldet. Jede hat eine Nummer. */
async function hands(page: Page) {
  const cdp = await page.context().newCDPSession(page), down = new Map<number, { x: number; y: number }>();
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: Iterable<[number, { x: number; y: number }]>) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...points].map(([id, p]) => ({ id, ...p })) });
  return {
    put: async (id: number, x: number, y: number) => { const type = down.has(id) ? 'touchMove' : 'touchStart'; await send(type, down.set(id, { x, y })); },
    /** Beim Loslassen nennt der Browser nur die Berührung, die endet. */
    lift: async (id: number) => { await send('touchEnd', [[id, down.get(id)!]]); down.delete(id); },
  };
}

/** Schreibt 十 auf /write. Mit `rest` liegt dabei die Hand auf (Ort als Anteil des Feldes) und rutscht immer ein wenig mit. */
async function writeTen(page: Page, rest?: readonly [number, number]) {
  await start(page, '/write?w=%E5%8D%81');
  await expect(page.getByTestId('write-message')).toHaveText('Strich 1 von 2');
  const box = (await page.getByTestId('write-pad').boundingBox())!, touch = await hands(page);
  const at = (x: number, y: number) => [box.x + x * box.width, box.y + y * box.height] as const;
  const hand = async (k: number) => { if (rest) await touch.put(1, ...at(rest[0] + 0.004 * k, rest[1])); };
  const stroke = async (from: readonly [number, number], to: readonly [number, number]) => {
    for (let k = 0; k <= 10; k++) {
      await touch.put(2, ...at(from[0] + ((to[0] - from[0]) * k) / 10, from[1] + ((to[1] - from[1]) * k) / 10));
      await hand(k % 3);
    }
    await touch.lift(2);
  };
  await hand(0);
  await stroke([0.11, 0.45], [0.91, 0.41]);
  await expect(page.getByTestId('write-message')).toHaveText('Strich 2 von 2');
  await stroke([0.45, 0.09], [0.5, 0.91]);
  if (rest) await touch.lift(1);
  await expect(page.getByText('Ohne Fehler!')).toBeVisible();
  // Weder verschoben noch vergrößert
  expect(await page.evaluate(() => [visualViewport!.scale, visualViewport!.offsetTop, scrollY])).toEqual([1, 0, 0]);
}

test('Schreiben, während die Hand auf dem Feld liegt', ({ page }) => writeTen(page, [0.6, 0.9]));
test('Schreiben, während die Hand neben dem Feld liegt', ({ page }) => writeTen(page, [0.5, 1.3]));
test('Schreiben mit einem Finger auf einem kleinen Handy', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 568 });
  await writeTen(page);
});

test('„Fertig“ nach dem Schreiben führt auch dann zur Startseite, wenn darunter keine Seite liegt', async ({ page }) => {
  // So ist es nach dem Neuladen im Browser. Der Knopf tat dann nichts.
  await writeTen(page);
  await page.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByText('Gut geschrieben!')).toBeVisible();
  await page.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByText('Lektion starten')).toBeVisible();
});

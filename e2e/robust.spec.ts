// Seltene Lagen, an denen die App nicht scheitern darf (Issue #159): Speicher voll oder gesperrt, beim Schreiben liegt die Hand auf.
import { expect, test, type Page } from '@playwright/test';
import { settle } from './seiten';

const KEY = 'dudu.state.v1';
/** Setzt den Lernstand einmal ein, danach gehört er der App. */
async function start(page: Page, path: string, state: object = {}) {
  await page.addInitScript(([k, s]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, s); }, [KEY, JSON.stringify({
    settings: { level: 1, tourSeen: true }, progress: {}, cards: {}, starred: [], ...state,
  })] as const);
  await page.goto(path);
}
/** Erster Start bis zur Startseite. */
async function begin(page: Page) {
  await page.goto('/');
  await page.getByText('HSK 2', { exact: true }).click();
  await settle(page);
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

/** Ein Wort, das seit gestern dran ist. */
const due = (hanzi: string) => ({ hanzi, card: { due: new Date(Date.now() - 86_400_000).toISOString(), stability: 5, difficulty: 5, elapsed_days: 1, scheduled_days: 3, learning_steps: 0, reps: 3, lapses: 0, state: 2, last_review: new Date(Date.now() - 4 * 86_400_000).toISOString() } });

for (const asleep of [false, true]) {
  test(`Zwei Fenster: Das alte überschreibt nicht, was im neuen gelernt wurde${asleep ? ', auch wenn es dabei schlief' : ''}`, async ({ context, page: old }) => {
    // Ein Reiter im Hintergrund kann schlafen. Dann erfährt er erst beim Zurückkommen, dass ein anderer weitergelernt hat.
    if (asleep) await old.addInitScript(() => addEventListener('storage', (e) => e.stopImmediatePropagation(), true));
    await start(old, '/', { cards: { 猫: due('猫'), 狗: due('狗') } });
    await expect(old.getByText('2 Wörter wiederholen')).toBeVisible();

    const fresh = await context.newPage();
    await fresh.goto('/review');
    await fresh.getByRole('button', { name: 'Aufdecken', exact: true }).click();
    await fresh.waitForTimeout(400); // Gleich nach dem Aufdecken zählt ein Tippen nicht, es war vielleicht ein doppeltes.
    await fresh.getByRole('button', { name: /Gewusst/ }).click();
    await expect(fresh.getByText('2 von 2')).toBeVisible();
    await fresh.close();

    if (asleep) await old.evaluate(() => document.dispatchEvent(new Event('visibilitychange', { bubbles: true })));
    await expect(old.getByText('1 Wort wiederholen')).toBeVisible();
    await old.getByRole('tab', { name: 'Ich' }).click();
    await old.getByRole('radio', { name: 'Dunkel' }).click();
    const reps = await old.evaluate((k) => Object.values((JSON.parse(localStorage.getItem(k) ?? '') as { cards: Record<string, { card: { reps: number } }> }).cards).map((c) => c.card.reps).sort(), KEY);
    expect(reps).toEqual([3, 4]);
  });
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

test('Laptop mitten in der Geschichte zugeklappt: Die Stunden bis zum Aufklappen sind keine Lernzeit', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-04T17:00:00') });
  await start(page, '/');
  await page.getByRole('button', { name: 'Lektion starten' }).click();
  await expect(page.getByRole('button', { name: 'Nachsprechen' })).toBeVisible();
  await page.clock.runFor(150_000);
  await page.clock.fastForward('03:00:00'); // wie beim Zuklappen: Die Uhr springt, dazwischen geschieht nichts
  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(page.getByText('Heute 3 von 10 Minuten')).toBeVisible();
});

test('Laptop mitten in der Geschichte stehen gelassen: Nach ein paar Minuten ohne Maus und Tasten zählt nichts mehr', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-04T17:00:00') });
  await start(page, '/');
  await page.getByRole('button', { name: 'Lektion starten' }).click();
  await expect(page.getByRole('button', { name: 'Nachsprechen' })).toBeVisible();
  await page.clock.runFor(20 * 60_000);
  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(page.getByText(/Heute [45] von 10 Minuten/)).toBeVisible();
});

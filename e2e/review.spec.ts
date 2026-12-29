// Regressionstests aus dem Gesamt-Review vom 23.12.2026 (Issue #115).
import { expect, test, type Page } from '@playwright/test';

const KEY = 'dudu.state.v1';
const card = (hanzi: string, fromText?: string, extra = {}) => ({
  hanzi, fromText, ...extra,
  card: { due: '2026-01-01T00:00:00Z', stability: 5, difficulty: 5, elapsed_days: 1, scheduled_days: 3, learning_steps: 0, reps: 3, lapses: 0, state: 2, last_review: '2025-12-28T00:00:00Z' },
});
async function start(page: Page, o: { level?: number; cards?: object; progress?: object; starred?: string[] } = {}) {
  await page.addInitScript(([k, s]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, s); }, [KEY, JSON.stringify({
    settings: { level: o.level ?? 1, tourSeen: true }, progress: o.progress ?? {}, cards: o.cards ?? {}, starred: o.starred ?? [],
  })] as const);
}
const saved = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), KEY);

/** Spracherkennung zum Fernsteuern: __say(text) liefert ein Zwischenergebnis, __end() beendet. abort() meldet wie Android noch „end“. */
const fakeSpeech = (page: Page) => page.addInitScript(() => {
  const w = window as unknown as Record<string, unknown>;
  class Fake extends EventTarget {
    [k: string]: unknown;
    fire(type: string, data: object = {}) {
      const e = Object.assign(new Event(type), data);
      this.dispatchEvent(e);
      (this[`on${type}`] as ((x: Event) => void) | undefined)?.(e);
    }
    start() { w.__rec = this; setTimeout(() => this.fire('start'), 0); }
    stop() { setTimeout(() => this.fire('end'), 0); }
    abort() { setTimeout(() => this.fire('end'), 50); }
  }
  w.webkitSpeechRecognition = Fake; w.SpeechRecognition = Fake;
  w.__say = (t: string) => {
    const r = Object.assign([{ transcript: t, confidence: 1 }], { isFinal: true });
    (w.__rec as Fake).fire('result', { results: [r], resultIndex: 0 });
  };
  w.__end = () => (w.__rec as Fake).fire('end');
  navigator.mediaDevices.getUserMedia = async () => new MediaStream();
});
const say = (page: Page, t: string) => page.evaluate((x) => (window as unknown as { __say(s: string): void }).__say(x), t);

test('Wort außerhalb der HSK-Liste: Bedeutung im Fenster, Pinyin beim Wiederholen, in „Meine“', async ({ page }) => {
  await start(page, { cards: { 毛笔字: card('毛笔字', 'h3-xue-shu-fa') } });
  await page.goto('/words');
  await page.getByText('Meine (1)').click();
  await page.getByText('毛笔字', { exact: true }).click();
  await expect(page.getByText('Pinselschrift, Kalligrafie').last()).toBeVisible();
  await expect(page.getByText(/Nicht in der HSK-Liste/)).toBeVisible();
  await page.goto('/review');
  await page.getByText('Aufdecken', { exact: true }).click();
  await expect(page.getByText('máo bǐ zì')).toBeVisible();
});

test('Wörter: Suche findet Wörter aller Stufen', async ({ page }) => {
  await start(page, { level: 5 });
  await page.goto('/words');
  await page.getByLabel('Wörter suchen').fill('Katze');
  await expect(page.getByText('Suche in allen Stufen')).toBeVisible();
  await expect(page.getByText('猫', { exact: true })).toBeVisible();
});

test('Stern weg behält den Lernstand eines Worts aus einer Geschichte', async ({ page }) => {
  await start(page, { cards: { 猫: card('猫', 'h1-wang-jia') }, starred: ['猫'] });
  await page.goto('/words');
  await page.getByText('Meine (1)').click();
  await page.getByRole('button', { name: 'Nicht mehr merken' }).click();
  await expect(page.getByText('Meine (1)')).toBeVisible();
  expect((await saved(page)).cards['猫'].card.reps).toBe(3);
});

test('Kurz in eine Geschichte schauen zählt nicht als Lerntag, eine Minute schon', async ({ page }) => {
  await page.clock.install();
  await start(page);
  await page.goto('/lesson/h1-wang-jia');
  await expect(page.getByTestId('inline-word').first()).toBeVisible();
  await page.clock.runFor(10_000);
  await page.getByRole('button', { name: 'Zurück', exact: true }).click();
  await expect(page.getByText('Lektion starten')).toBeVisible();
  expect((await saved(page)).progress.streak ?? 0).toBe(0);
  await page.getByTestId('start-lesson').click();
  await expect(page.getByTestId('inline-word').first()).toBeVisible();
  await page.clock.runFor(70_000);
  await page.getByRole('button', { name: 'Zurück', exact: true }).filter({ visible: true }).click();
  await expect.poll(async () => (await saved(page)).progress.streak).toBe(1);
});

test('Startseite geht über Nacht mit: neuer Tag, neue Minuten', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-23T22:00:00') });
  await start(page, { progress: { minutesByDay: { '2026-12-23': 12 }, streak: 1, lastDay: '2026-12-23' } });
  await page.goto('/');
  await expect(page.getByText('Tagesziel geschafft: 12 Minuten heute')).toBeVisible();
  await page.clock.fastForward('10:00:00');
  await expect(page.getByText('Heute 0 von 10 Minuten')).toBeVisible();
  await expect(page.getByText('Guten Morgen')).toBeVisible();
});

test('Nachsprechen: Weiterblättern während der Aufnahme bewertet keinen falschen Satz', async ({ page }) => {
  await fakeSpeech(page);
  await start(page);
  await page.goto('/speak/h1-wang-jia');
  await page.getByTestId('mic').click();
  await expect(page.getByRole('button', { name: 'Aufnahme beenden' })).toBeVisible();
  await page.waitForTimeout(100);
  await say(page, '我叫王明');
  await expect(page.getByText('我叫王明', { exact: true })).toBeVisible();
  await page.getByText('Satz überspringen').click();
  await expect(page.getByText('Nachsprechen 2/7')).toBeVisible();
  await page.waitForTimeout(300);
  expect((await saved(page)).progress.bestScores ?? {}).toEqual({});
  // Danach geht es normal weiter, auch mit Ziffern aus der Erkennung.
  await page.getByTestId('mic').click();
  await page.waitForTimeout(100);
  await say(page, '我家有4个人');
  await page.evaluate(() => (window as unknown as { __end(): void }).__end());
  await expect.poll(async () => (await saved(page)).progress.bestScores).toEqual({ 'h1-wang-jia:1': 100 });
});

test('Nachsprechen: beim Nachholen nur die fehlenden Sätze, danach das Quiz', async ({ page }) => {
  await fakeSpeech(page);
  const bestScores = Object.fromEntries([0, 1, 3, 5, 6].map((i) => [`h1-wang-jia:${i}`, 80]));
  await start(page, { progress: { bestScores } });
  await page.goto('/speak/h1-wang-jia');
  await expect(page.getByText('Nachsprechen 3/7')).toBeVisible(); // erster fehlender Satz
  for (let i = 0; i < 5; i++) await page.getByText(/Satz überspringen|Weiter zum Quiz/).click();
  await page.getByRole('button', { name: 'Zu Satz 3' }).click();
  await page.getByText('Satz überspringen').click();
  await expect(page.getByText('Nachsprechen 5/7')).toBeVisible();
});

test('Langsam umschalten wirkt schon beim laufenden Vorlesen', async ({ page }) => {
  await start(page);
  await page.goto('/lesson/h1-wang-jia');
  await page.getByRole('button', { name: 'Vorlesen', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  const normal = page.waitForRequest((r) => /h1-wang-jia-0.*\.ogg/.test(r.url()));
  await page.getByRole('checkbox', { name: 'Langsam' }).click();
  await normal;
  await expect(page.getByRole('checkbox', { name: 'Langsam' })).not.toBeChecked();
});

test('Wiederholen: mehr als eine Runde fällig', async ({ page }) => {
  const words = [...'一二三四五六七八九十我你他她好大小人水火山月'];
  await start(page, { cards: Object.fromEntries(words.map((w) => [w, card(w)])) });
  await page.goto('/review');
  for (let i = 0; i < 20; i++) await page.getByRole('button', { name: 'Wort überspringen' }).click();
  await expect(page.getByText('Runde geschafft!')).toBeVisible();
  await page.getByText('Noch eine Runde').click();
  await expect(page.getByText(`1 von ${words.length - 20}`)).toBeVisible();
});

test('Wort-Fenster bleibt bei „Sehr groß“ auf kleinem Handy lesbar', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.addInitScript((k) => localStorage.setItem(k, JSON.stringify({ settings: { level: 1, tourSeen: true, fontScale: 1.4 } })), KEY);
  await page.goto('/words');
  await page.getByLabel('Wörter suchen').fill('火车站');
  await page.getByRole('button', { name: /^火车站, / }).click();
  const pinyin = page.getByTestId('word-sheet').getByText('huǒ chē zhàn');
  await expect(pinyin).toBeVisible();
  expect((await pinyin.boundingBox())!.height).toBeLessThan(40); // eine Zeile
  await page.getByText('Schreiben üben').scrollIntoViewIfNeeded();
  await expect(page.getByText('Schreiben üben')).toBeInViewport();
});

// Nach der letzten Übung stand „Alles geschrieben, keine neuen Wörter“ statt des Lobs.
test('Schreiben endet mit dem Lob', async ({ page }) => {
  await start(page, { cards: { 十: card('十') } });
  await page.goto('/write?w=%E5%8D%81');
  await expect(page.getByTestId('write-message')).toHaveText('Strich 1 von 2');
  const box = (await page.getByTestId('write-pad').boundingBox())!;
  for (const [x0, y0, x1, y1] of [[0.11, 0.45, 0.91, 0.41], [0.45, 0.09, 0.5, 0.91]]) {
    await page.mouse.move(box.x + x0 * box.width, box.y + y0 * box.height);
    await page.mouse.down();
    await page.mouse.move(box.x + x1 * box.width, box.y + y1 * box.height, { steps: 12 });
    await page.mouse.up();
    await page.waitForTimeout(300);
  }
  await expect(page.getByText('Ohne Fehler!')).toBeVisible();
  await page.getByText('Fertig', { exact: true }).click();
  await expect(page.getByText('Gut geschrieben!')).toBeVisible();
});

// Was in Safari und Firefox anders ist als in Chrome (Issue #213), hier in Chrome nachgestellt.
import { expect, test, type Page } from '@playwright/test';
import { fakeSpeech } from './sprechen';

const begin = (page: Page) => page.addInitScript((s) => {
  if (!localStorage.getItem('dudu.state.v1')) localStorage.setItem('dudu.state.v1', s);
}, JSON.stringify({ settings: { level: 1, tourSeen: true }, progress: {}, cards: {}, starred: [] }));

/** Öffnet eine Seite und wartet, bis ein Text aus ihrem Inhalt zu sehen ist. */
async function open(page: Page, path: string, word: string) {
  await page.goto(path);
  await expect(page.getByText(word).filter({ visible: true }).first()).toBeVisible();
}

test('Vorlesen: Die App springt erst in eine Aufnahme, wenn der Browser sie kennt', async ({ page }) => {
  await begin(page);
  // In WebKit 18.4 unter Linux bliebe die Aufnahme sonst stehen, während sie angeblich spielt.
  await page.addInitScript(() => {
    const jumps: { to: number; ready: number }[] = [];
    Object.assign(window, { __jumps: jumps });
    const time = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'currentTime')!;
    Object.defineProperty(HTMLMediaElement.prototype, 'currentTime', {
      ...time, set(this: HTMLMediaElement, to: number) { jumps.push({ to, ready: this.readyState }); time.set!.call(this, to); },
    });
  });
  const jumps = () => page.evaluate(() => (window as unknown as { __jumps: { to: number; ready: number }[] }).__jumps);
  await open(page, '/lesson/h1-wang-jia', 'Nachsprechen');
  await page.getByRole('button', { name: 'Satz 3 anhören' }).click();
  await expect(page.getByRole('group', { name: /^Satz 3/ }).getByTestId('spoken-word')).toBeVisible();
  await page.getByRole('button', { name: '爸爸, bàba' }).first().click();
  await expect.poll(async () => (await jumps()).length).toBeGreaterThan(1);
  for (const jump of await jumps()) { expect(jump.ready).toBeGreaterThan(0); expect(jump.to).toBeGreaterThan(1); }
});

test('Nachsprechen: Firefox bietet eine Spracherkennung an, die nie antwortet. Die App sagt gleich, dass er nicht zuhören kann', async ({ page }) => {
  await begin(page);
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'webkitSpeechRecognition');
    Object.assign(window, { SpeechRecognition: class extends EventTarget { start() {} stop() {} abort() {} } });
  });
  await open(page, '/speak/h1-wang-jia', 'Satz überspringen');
  await page.getByTestId('mic').click();
  await expect(page.getByText(/^Dieser Browser kann leider nicht zuhören/).first()).toBeVisible();
  await expect(page.getByText(/Ich höre zu/)).toHaveCount(0);

  await open(page, '/feedback', 'Per Nachricht senden');
  await page.getByTestId('feedback-mic').click();
  await expect(page.getByText(/^Dieses Gerät kann hier nicht diktieren/).first()).toBeVisible();
});

test('Nachsprechen: Wer nichts sagt und das Zuhören beendet, erfährt, dass nichts zu hören war', async ({ page }) => {
  await begin(page);
  await fakeSpeech(page);
  await open(page, '/speak/h1-wang-jia', 'Satz überspringen');
  const mic = page.getByTestId('mic'), nothing = page.getByText('Ich habe nichts gehört. Tippe auf das Mikrofon und sprich den Satz.').first();
  await mic.click();
  await expect(page.getByText(/Ich höre zu/).first()).toBeVisible();
  await page.waitForTimeout(400);
  await mic.click();
  await expect(nothing).toBeVisible();
  // Beim nächsten Satz ist der Hinweis wieder weg.
  await page.getByText('Satz überspringen').click();
  await expect(nothing).toHaveCount(0);
});

test('Der Browser soll den Lernstand behalten: Die App bittet ihn einmal je Besuch darum', async ({ page, browserName }) => {
  await begin(page);
  await page.addInitScript(() => {
    Object.assign(window, { __asked: 0 });
    StorageManager.prototype.persist = async () => { (window as unknown as { __asked: number }).__asked++; return true; };
  });
  const asked = () => page.evaluate(() => (window as unknown as { __asked: number }).__asked);
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('dudu.state.v1')!).settings.appearance);
  for (const visit of [1, 2]) {
    await open(page, '/me', 'Hell oder dunkel');
    expect(await asked(), `Besuch ${visit}, noch nichts gespeichert`).toBe(0);
    for (const [name, appearance] of [['Dunkel', 'dark'], ['Hell', 'light']]) {
      await page.getByRole('radio', { name }).click();
      await expect.poll(saved).toBe(appearance);
    }
    // Firefox würde mitten im Lernen nachfragen, dort lässt die App es bleiben.
    expect(await asked(), `Besuch ${visit}`).toBe(browserName === 'firefox' ? 0 : 1);
  }
});

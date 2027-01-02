// Laptop-Ansicht der Web-Version (ADR 0009): Menü links, Wort neben dem Text, Tastatur, Maus, eigene Aufnahme.
import { devices, expect, test, type Page } from '@playwright/test';

test.use({
  ...devices['Desktop Chrome'],
  viewport: { width: 1366, height: 650 }, // 1366 × 768 minus Browserleiste
  permissions: ['microphone'],
  launchOptions: {
    ...(process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : {}),
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
  },
});

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    const card = (hanzi: string) => ({ hanzi, card: { due: '2026-01-01T00:00:00Z', stability: 5, difficulty: 5, elapsed_days: 1, scheduled_days: 3, learning_steps: 0, reps: 3, lapses: 0, state: 2, last_review: '2025-12-28T00:00:00Z' } });
    if (!localStorage.getItem('dudu.state.v1')) localStorage.setItem('dudu.state.v1', JSON.stringify({ settings: { level: 1, tourSeen: true }, progress: {}, cards: { 猫: card('猫'), 家: card('家') }, starred: [] }));
    // Spracherkennung nachgestellt: hört beim Beenden 我叫王明.
    class Fake extends EventTarget {
      start() {}
      stop() {
        const r = Object.assign([{ transcript: '我叫王明', confidence: 1 }], { isFinal: true });
        this.dispatchEvent(Object.assign(new Event('result'), { resultIndex: 0, results: [r] }));
        this.dispatchEvent(new Event('end'));
      }
      abort() {}
    }
    Object.assign(window, { webkitSpeechRecognition: Fake });
  });
});
test.afterEach(() => expect(errors).toEqual([]));

/** Worauf die Tastatur gerade steht, wenn man es nicht sehen kann, sonst null. */
const hiddenFocus = (page: Page) => page.evaluate(() => {
  const el = document.activeElement!;
  return el.closest('[aria-hidden=true]') ? (el.getAttribute('aria-label') ?? el.textContent)?.slice(0, 40) || 'etwas ohne Namen' : null;
});
const noSidewaysScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

test('Menü links führt überallhin, auch von Unterseiten', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByTestId('side-nav');
  await expect(page.getByRole('tab')).toHaveCount(4);
  await nav.getByRole('tab', { name: 'Wörter' }).click();
  await expect(page.getByText('Dein Stand')).toBeVisible();
  await expect(nav.getByRole('tab', { name: 'Wörter' })).toHaveAttribute('aria-selected', 'true');
  await nav.getByRole('tab', { name: 'Lesen' }).click();
  await page.getByText('Lektion starten').click();
  await page.getByText('Nachsprechen').click();
  await nav.getByRole('tab', { name: 'Ich' }).click();
  await expect(page.getByText('Mein Fortschritt')).toBeVisible();
  // Direkt auf einer Unterseite eingestiegen
  await page.goto('/speak/h1-wang-jia');
  await nav.getByRole('tab', { name: 'Schreiben' }).click();
  await expect(page.getByText('Übungsrunde')).toBeVisible();
});

test('Lektion: Wort steht neben dem Text, ohne ihn zu verdecken', async ({ page }) => {
  await page.goto('/lesson/h1-wang-jia');
  const panel = page.getByTestId('word-panel');
  await expect(panel.getByText('Klick auf ein Wort')).toBeVisible();
  await page.getByRole('button', { name: '爸爸, bàba' }).first().click();
  await expect(panel.getByTestId('strichfolge')).toBeVisible();
  // Gleich das nächste Wort, ohne etwas zu schließen
  await page.getByRole('button', { name: '家, jiā' }).first().click();
  await expect(panel.getByLabel(/Strichfolge von 家/)).toBeVisible();
  await expect(page.locator('[aria-modal="true"]')).toHaveCount(0);
  // Im Text bleibt markiert, welches Wort rechts erklärt wird, auch wenn die Maus woanders ist.
  await page.mouse.move(2, 2);
  const none = ['background-color', 'rgba(0, 0, 0, 0)'] as const;
  await expect(page.getByRole('button', { name: '家, jiā' }).first()).not.toHaveCSS(...none);
  await expect(page.getByRole('button', { name: '爸爸, bàba' }).first()).toHaveCSS(...none);
  await panel.getByRole('button', { name: 'Schließen' }).click();
  await expect(panel.getByText('Klick auf ein Wort')).toBeVisible();
});

test('Lektion: Leertaste liest vor und hält an, auch nach einem Klick, Pfeile springen', async ({ page }) => {
  await page.goto('/lesson/h1-wang-jia');
  await page.getByRole('checkbox', { name: 'Deutsch' }).click();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Deutsch' })).toBeChecked(); // Knopf nicht nochmal ausgelöst
  await expect(page.getByTestId('spoken-word').first()).toBeAttached();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Pause' })).toHaveCount(0);
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('button', { name: 'Satz 2 stoppen' })).toBeVisible();
  // Mit Tab angesteuert gehört die Leertaste dem Knopf
  await page.keyboard.press('Space');
  await page.getByRole('checkbox', { name: 'Pinyin' }).click();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await expect(page.getByRole('checkbox', { name: 'Deutsch' })).not.toBeChecked();
});

test('Nachsprechen: mit der Leertaste aufnehmen, bewerten und sich selbst anhören', async ({ page }) => {
  await page.goto('/speak/h1-wang-jia');
  await expect(page.getByTestId('mic')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Aufnahme beenden' })).toBeVisible();
  await page.waitForTimeout(600);
  await page.keyboard.press('Space');
  await expect(page.getByTestId('syllable')).toHaveCount(4);
  await expect(page.getByTestId('syllable').first()).toBeInViewport();
  await expect(page.getByText('Nächster Satz')).toBeInViewport({ ratio: 1 });
  const mine = page.getByRole('button', { name: 'Mich anhören' });
  await expect(mine).toBeEnabled();
  await page.evaluate(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      this.addEventListener('playing', () => { (window as unknown as { __played: string }).__played = this.currentSrc; });
      return play.call(this);
    };
  });
  await mine.click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __played?: string }).__played ?? '')).toContain('blob:');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByText('Nachsprechen 2/7')).toBeVisible();
});

test('Nachsprechen: Browser ohne Spracherkennung bekommt einen Hinweis statt eines Fehlers', async ({ page }) => {
  await page.addInitScript(() => { for (const k of ['webkitSpeechRecognition', 'SpeechRecognition']) delete (window as unknown as Record<string, unknown>)[k]; });
  await page.goto('/speak/h1-wang-jia');
  await page.getByTestId('mic').click();
  await expect(page.getByText(/Öffne Dúdu in Google Chrome/).first()).toBeVisible(); // steht ein zweites Mal für die Vorlesefunktion da
});

test('Nachsprechen: nur mit der Tastatur über den fehlenden Satz und die Fragen bis zum Siegel', async ({ page }) => {
  // Alle Sätze bis auf den letzten sind schon gesprochen.
  await page.addInitScript(() => localStorage.setItem('dudu.state.v1', JSON.stringify({ settings: { level: 1, tourSeen: true, speech: true }, cards: {}, starred: [],
    progress: { bestScores: Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [`h1-wang-jia:${i}`, 90])) } })));
  await page.goto('/speak/h1-wang-jia');
  await expect(page.getByText('Nachsprechen 7/7')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByText('Noch ein Satz fehlt')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.getByTestId('mic')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Aufnahme beenden' })).toBeVisible();
  await page.waitForTimeout(600);
  await page.keyboard.press('Space');
  await expect(page.getByText('Weiter zum Quiz')).toBeVisible();
  await expect(page.getByTestId('syllable').first()).toBeVisible();
  await page.keyboard.press('ArrowRight');
  const option = page.getByTestId('quiz-option'), richtig = page.getByRole('button', { name: /, richtig$/ });
  await expect(page.getByText('Frage 1 von 2')).toBeVisible();
  await page.keyboard.press('Space'); // noch keine Antwort: führt nicht weiter
  await page.keyboard.press('9'); // so viele Antworten gibt es nicht
  await expect(richtig).toHaveCount(0);
  await page.keyboard.press('2');
  await expect(richtig).toHaveCount(1);
  await expect(option.nth(1)).toHaveAccessibleName(/richtig$/);
  await page.keyboard.press('Space');
  await expect(page.getByText('Frage 2 von 2')).toBeVisible();
  await page.keyboard.press('1');
  await page.keyboard.press('Space');
  await expect(page.getByText('Siegel verdient')).toBeVisible();
  await page.keyboard.press('Space'); // einmal zu oft gedrückt: Das Siegel bleibt stehen
  await expect(page.getByText('Zur Startseite')).toBeVisible();
});

test('Wiederholen mit Leertaste, 1 und 2', async ({ page }) => {
  await page.goto('/review');
  await expect(page.getByText('1 von 2')).toBeVisible();
  await page.keyboard.press('2'); // noch zugedeckt: zählt nicht
  await expect(page.getByText('1 von 2')).toBeVisible();
  await page.keyboard.press('Space');
  await page.keyboard.press('2');
  await expect(page.getByText('2 von 2')).toBeVisible();
  // Zurück zu einer bewerteten Karte: Die Leertaste drückt auch dort den Hauptknopf.
  await page.getByRole('button', { name: 'Vorheriges Wort' }).click();
  await expect(page.getByText('Schon bewertet: gewusst')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.getByText('2 von 2')).toBeVisible();
  await page.keyboard.press('Space');
  await page.keyboard.press('1');
  await expect(page.getByText('1 von 2 gewusst.', { exact: false })).toBeVisible();
});

// Reiter, Auswahlfelder und Schalter sind für den Browser keine echten Knöpfe. Ihre Taste kommt ohne Stelle auf dem Bildschirm an (Issue #200).
test('Reiter, Auswahlfelder und Schalter gehen auch mit der Eingabetaste', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('side-nav').getByRole('tab', { name: 'Wörter' }).press('Enter');
  await expect(page).toHaveURL(/\/words/);
  const level = page.getByRole('radio', { name: 'HSK 2' });
  await level.press('Enter');
  await expect(level).toBeChecked();
  await page.setViewportSize({ width: 600, height: 650 });
  await expect(page.getByTestId('side-nav')).toHaveCount(0); // sonst trifft die Taste noch das Menü, das gerade verschwindet
  await page.getByRole('tab', { name: 'Ich' }).press('Enter');
  const german = page.getByRole('switch', { name: 'Deutsche Übersetzung immer zeigen' });
  await german.press('Enter');
  await expect(german).toBeChecked();
});

// Die anderen Reiter liegen im Browser fertig neben dem offenen. Kam die Tabulator-Taste auf ihre Knöpfe, schob der Browser sie ins Bild.
test('Die Tabulator-Taste bleibt auf der offenen Seite', async ({ page }) => {
  const nav = page.getByTestId('side-nav');
  await page.goto('/');
  await expect(page.getByText('Lektion starten')).toBeVisible();
  for (const [open, key] of [['Wörter', 'Tab'], ['Lesen', 'Shift+Tab'], ['Schreiben', 'Tab'], ['Wörter', 'Shift+Tab']] as const) {
    await nav.getByRole('tab', { name: open }).click();
    await expect(nav.getByRole('tab', { name: open })).toHaveAttribute('aria-selected', 'true');
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press(key);
      expect(await hiddenFocus(page), `„${open}“, ${i + 1}-mal ${key}`).toBeNull();
    }
  }
});

test('Lektion: Mit der Tabulator-Taste bleibt jedes Wort über der Leiste unten', async ({ page }) => {
  await page.goto('/lesson/h1-wang-jia');
  await page.getByRole('button', { name: 'Satz 3 anhören' }).focus();
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press('Tab');
    const behind = () => page.evaluate(() => {
      const el = document.activeElement!, { left, top, width, height } = el.getBoundingClientRect();
      const seen = document.elementFromPoint(left + width / 2, top + height / 2);
      return el.contains(seen) ? null : el.getAttribute('aria-label') ?? el.textContent;
    });
    await expect.poll(behind, { message: `${i + 1}-mal Tab` }).toBeNull();
  }
});

test('Wörter: Suche tippt normal, Wort öffnet als Dialog, Esc schließt', async ({ page }) => {
  await page.goto('/words');
  await page.getByLabel('Wörter suchen').click();
  await page.keyboard.type('Katze');
  await page.getByRole('button', { name: /^猫,/ }).first().click();
  const sheet = page.getByTestId('word-sheet');
  await expect(sheet).toBeVisible();
  await expect.poll(async () => (await sheet.boundingBox())!.width).toBeLessThanOrEqual(520);
  await expect(page.getByRole('dialog')).toBeVisible(); // Einblenden fertig, erst dann hört das Fenster auf Esc
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
});

test('Wort-Fenster: Die Tastatur steht gleich auf „Schließen“, bleibt im Fenster und danach wieder auf dem Wort', async ({ page }) => {
  await page.goto('/words');
  await page.getByLabel('Wörter suchen').fill('Katze');
  const word = page.getByRole('button', { name: /^猫,/ }).first(), dialog = page.getByRole('dialog');
  await word.press('Enter');
  await expect(dialog.getByRole('button', { name: 'Schließen' }).first()).toBeFocused();
  for (const key of ['Tab', 'Shift+Tab']) for (let i = 0; i < 12; i++) {
    await page.keyboard.press(key);
    expect(await hiddenFocus(page), `${i + 1}-mal ${key}`).toBeNull();
    await expect(dialog.locator(':focus')).toHaveCount(1);
  }
  await page.keyboard.press('Escape');
  await expect(word).toBeFocused();
});

for (const [width, height] of [[1024, 640], [1366, 650], [1920, 950]] as const) {
  test(`Schreiben mit der Maus, Feld und Knöpfe passen ins Fenster: ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/write?w=%E5%8D%81');
    const pad = page.getByTestId('write-pad');
    await expect(pad).toBeVisible();
    const box = (await pad.boundingBox())!;
    expect(box.width).toBeGreaterThan(400);
    await expect(page.getByText('Von vorn')).toBeInViewport({ ratio: 1 });
    await expect(page.getByTestId('write-message')).toBeInViewport({ ratio: 1 });
    for (const [a, b] of [[[0.11, 0.45], [0.91, 0.41]], [[0.45, 0.09], [0.5, 0.91]]] as const) {
      await page.mouse.move(box.x + a[0] * box.width, box.y + a[1] * box.height);
      await page.mouse.down();
      await page.mouse.move(box.x + b[0] * box.width, box.y + b[1] * box.height, { steps: 12 });
      await page.mouse.up();
    }
    await expect(page.getByText('Ohne Fehler!')).toBeVisible();
    for (const path of ['/', '/words', '/me', '/lesson/h1-wang-jia']) {
      await page.goto(path);
      await page.waitForTimeout(300);
      expect(await noSidewaysScroll(page)).toBe(true);
    }
  });
}

test('Fenster schmaler ziehen: aus dem Menü links wird die Leiste unten, der Bildschirm bleibt', async ({ page }) => {
  await page.goto('/lesson/h1-wang-jia');
  await page.getByRole('checkbox', { name: 'Langsam' }).click();
  await page.setViewportSize({ width: 600, height: 800 });
  await expect(page.getByTestId('side-nav')).toHaveCount(0);
  await expect(page.getByRole('checkbox', { name: 'Langsam' })).not.toBeChecked(); // Zustand nicht verloren
  await page.getByRole('button', { name: '家, jiā' }).first().click();
  await expect(page.locator('[aria-modal="true"]')).toBeVisible();
});

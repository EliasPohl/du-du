import { expect, test, type Page } from '@playwright/test';
import { clickTimes, settle } from './seiten';

// Sammelt Fehler aus der Seite; jeder Test endet mit „keine Fehler“.
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return errors;
}

async function onboard(page: Page, level = 'HSK 1') {
  await page.goto('/');
  await page.getByText(level, { exact: true }).click();
  await settle(page);
  await page.getByText("Los geht's").click();
  await page.getByRole('button', { name: 'Einführung überspringen' }).click();
  await expect(page.getByText('Lektion starten')).toBeVisible();
}

// Auf einer langsamen Leitung blieb die Seite für immer weiß: Fehlt eine Schrift oder dauert sie zu lange, meldet expo-font sie nie als geladen.
test('Startet auch, wenn eine Schrift fehlt', async ({ page }) => {
  await page.route('**/NotoSerifSC-500*', (r) => r.abort());
  await page.goto('/');
  await expect(page.getByText('Wie gut kannst du schon Chinesisch?')).toBeVisible();
});

test('Wartet nur kurz auf langsame Schriften und setzt sie später ein', async ({ page }) => {
  let deliver = () => {};
  const slow = new Promise<void>((done) => { deliver = done; });
  await page.route('**/NotoSerifSC-*', async (r) => { await slow; await r.continue(); });
  await page.goto('/');
  await expect(page.getByText('Wie gut kannst du schon Chinesisch?')).toBeVisible({ timeout: 10_000 });
  const arrived = () => page.evaluate(() => document.fonts.check('1em "NotoSerifSC-700"', '读'));
  expect(await arrived()).toBe(false);
  deliver();
  await expect.poll(arrived).toBe(true);
});

test('Onboarding führt zur heutigen Lektion', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await expect(page.getByText('Wie gut kannst du schon Chinesisch?')).toBeVisible();
  await onboard(page);
  await expect(page.getByText('Heute lesen')).toBeVisible();
  await expect(page.getByText('HSK 1', { exact: true }).first()).toBeVisible();
  await page.screenshot({ path: 'e2e/screens/home.png' });
  expect(errors).toEqual([]);
});

test('Lesen: Pinyin, Übersetzung, Wort-Popup mit deutscher Bedeutung', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page);
  await page.goto('/lesson/h1-wang-jia'); // feste Geschichte, der Vorschlag auf der Startseite ist zufällig
  await expect(page.getByText('王明的家').filter({ visible: true })).toBeVisible();
  await expect(page.getByText('jiào').first()).toBeVisible();
  await page.getByRole('button', { name: 'Übersetzung von Satz 1 zeigen' }).click();
  await expect(page.getByText('Ich heiße Wang Ming.')).toBeVisible();
  // Wieder zuklappen: Das Symbol schaltet um.
  await settle(page);
  await page.getByRole('button', { name: 'Übersetzung von Satz 1 ausblenden' }).click();
  await expect(page.getByText('Ich heiße Wang Ming.')).toBeHidden();
  await page.getByRole('button', { name: '猫, māo, neues Wort', exact: true }).click();
  await expect(page.getByText('Katze', { exact: true })).toBeVisible();
  await expect(page.getByText(/HSK 2, neu/)).toBeVisible();
  await page.screenshot({ path: 'e2e/screens/lesson-word.png' });
  expect(errors).toEqual([]);
});

test('Wort-Fenster zeichnet die Strichfolge', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page);
  await page.goto('/lesson/h1-wang-jia'); // feste Geschichte, der Vorschlag auf der Startseite ist zufällig
  await expect(page.getByText('王明的家').filter({ visible: true })).toBeVisible();
  await page.getByRole('button', { name: '猫, māo, neues Wort', exact: true }).click();
  const so = page.getByTestId('strichfolge');
  await expect(so).toBeVisible();
  await expect(page.getByText('Strichfolge, 11 Striche')).toBeVisible();
  await expect(so.locator('svg')).toHaveCount(1);
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'e2e/screens/strichfolge.png' });
  await page.getByRole('button', { name: 'Strichfolge nochmal zeigen' }).click();
  expect(errors).toEqual([]);
});

test.describe('Bewegung reduzieren', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('Strichfolge: Ohne Animationen erscheinen die Striche nacheinander, jeder ganz', async ({ page }) => {
    await onboard(page);
    await page.goto('/write?w=爱');
    await page.getByRole('button', { name: 'Vorführen' }).click();
    // Ganz zu sehen sind nur fertige Umrisse. Die Linie, die sonst den Strich entlangfährt, bleibt unsichtbar.
    const shown = () => page.getByTestId('strichfolge').locator('path').evaluateAll((all) => {
      const on = all.filter((x) => x.getAttribute('opacity') && Number(x.getAttribute('opacity')) > 0);
      return { whole: on.filter((x) => !x.hasAttribute('clip-path')).length, moving: on.filter((x) => x.hasAttribute('clip-path')).length };
    });
    const grows = async () => {
      const seen: number[] = [];
      while ((seen.at(-1) ?? 0) < 10 && seen.length < 400) {
        const { whole, moving } = await shown();
        expect(moving).toBe(0);
        if (whole !== seen.at(-1)) seen.push(whole);
        await page.waitForTimeout(40);
      }
      return seen;
    };
    // Kein Strich wird übersprungen: 1, 2, 3 … 10. Der allererste Blick kommt manchmal vor dem ersten Strich.
    expect((await grows()).filter((n) => n > 0)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    await page.getByRole('button', { name: 'Strichfolge nochmal zeigen' }).click();
    await expect.poll(async () => (await shown()).whole).toBeLessThan(4);
  });
});

test('Einführung nach der Stufenwahl, später unter Ich wieder aufrufbar', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await page.getByText('HSK 2', { exact: true }).click();
  await settle(page);
  await page.getByText("Los geht's").click();
  await expect(page.getByText('Kurze Einführung')).toBeVisible();
  for (const title of ['Lesen', 'Hören', 'Nachsprechen', 'Schreiben']) {
    await expect(page.getByLabel(new RegExp(`Seite \\d von 5: ${title}`))).toBeVisible();
    await page.getByRole('button', { name: 'Weiter' }).click();
    await settle(page);
  }
  await expect(page.getByText('Dranbleiben', { exact: true })).toBeInViewport();
  await page.screenshot({ path: 'e2e/screens/einfuehrung.png' });
  await page.getByRole('button', { name: "Los geht's" }).click();
  await expect(page.getByText('Lektion starten')).toBeVisible();
  await page.goto('/me');
  await page.getByRole('button', { name: 'Einführung ansehen' }).click();
  await expect(page.getByText('Kurze Einführung')).toBeVisible();
  await page.getByRole('button', { name: 'Einführung überspringen' }).click();
  await expect(page.getByText('Mein Fortschritt')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Pinyin lässt sich in drei Stufen umschalten', async ({ page }) => {
  await onboard(page);
  await page.goto('/lesson/h1-wang-jia');
  await page.getByText('Pinyin', { exact: true }).click();
  await expect(page.getByText('Pinyin: neu')).toBeVisible();
  await settle(page);
  await page.getByText('Pinyin: neu').click();
  await expect(page.getByText('Ohne Pinyin')).toBeVisible();
  await expect(page.getByText('jiào')).toHaveCount(0);
});

test('Nachsprechen zeigt Prozent unter jedem Zeichen, ohne Legende', async ({ page }) => {
  const errors = watchErrors(page);
  // Spracherkennung nachgestellt: aus 我叫王明 wird 我叫忘 (Ton falsch), 明 fehlt.
  await page.addInitScript(() => {
    class FakeRecognition extends EventTarget {
      start() {
        setTimeout(() => {
          const result = Object.assign([{ transcript: '我叫忘', confidence: 0.9 }], { isFinal: true });
          this.dispatchEvent(Object.assign(new Event('result'), { resultIndex: 0, results: [result] }));
          this.dispatchEvent(new Event('end'));
        }, 100);
      }
      stop() {}
      abort() {}
    }
    Object.assign(window, { webkitSpeechRecognition: FakeRecognition });
  });
  await onboard(page);
  await page.goto('/speak/h1-wang-jia');
  await page.getByTestId('mic').click();
  const syllables = page.getByTestId('syllable');
  await expect(syllables).toHaveCount(4);
  await expect(syllables).toContainText(['100 %', '100 %', '50 %', '0 %']);
  await expect(page.getByLabel('王, 50 Prozent, Ton prüfen')).toBeVisible();
  await expect(page.getByText('63 %', { exact: true })).toBeVisible();
  await expect(page.getByText('andere Silbe')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Nachsprechen zeigt Satz, Übersetzung und Mikrofon', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page);
  await page.goto('/speak/h1-wang-jia');
  await expect(page.getByText('Ich heiße Wang Ming.')).toBeVisible();
  await expect(page.getByText('Antippen und den Satz sprechen')).toBeVisible();
  await expect(page.getByTestId('mic')).toBeVisible();
  await page.getByText('Satz überspringen').click();
  await expect(page.getByText('In meiner Familie sind wir vier Personen.')).toBeVisible();
  await page.getByRole('button', { name: 'Zurück', exact: true }).last().click();
  await expect(page.getByText('Ich heiße Wang Ming.')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Wörter: Suche auf Deutsch, Themenfilter, Merken und Wiederholen', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page);
  await page.goto('/words');
  await page.getByPlaceholder(/Suchen/).fill('Katze');
  await page.getByRole('radio', { name: 'HSK 2' }).click();
  await expect(page.getByText('猫', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Merken', exact: true }).first().click();
  await expect(page.getByRole('button', { name: 'Nicht mehr merken' }).first()).toBeVisible();
  await page.goto('/review');
  await page.getByText('Aufdecken', { exact: true }).click();
  await expect(page.getByText('māo')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Noch einmal anhören' })).toBeVisible();
  await settle(page); // „Gewusst“ steht dort, wo eben noch „Aufdecken“ stand
  await page.getByText('Gewusst').click();
  await expect(page.getByText('Alles wiederholt!')).toBeVisible();
  // Stern zurücknehmen entfernt das Wort wieder aus „Meine“.
  await page.goto('/words');
  await expect(page.getByText('Meine (1)')).toBeVisible();
  await page.getByText('Meine (1)').click();
  await page.getByRole('button', { name: 'Nicht mehr merken' }).first().click();
  await expect(page.getByText('Meine (0)')).toBeVisible();
  await expect(page.getByText('Noch keine eigenen Wörter')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Ich: am Anfang ermutigende Sätze statt Nullen', async ({ page }) => {
  await onboard(page);
  await page.goto('/me');
  await expect(page.getByText('Serie beginnt heute')).toBeVisible();
  await expect(page.getByText('Dein erstes Siegel wartet')).toBeVisible();
  await expect(page.getByText('Tage in Folge')).toHaveCount(0);
});

test('Wortliste: Stufe folgt der Einstellung, Themen als Kacheln mit Stand', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page);
  await page.goto('/words');
  await expect(page.getByText('506 Wörter in HSK 1')).toBeVisible();
  await page.goto('/me');
  await page.getByRole('radio', { name: 'HSK 3' }).click();
  await page.getByRole('tab', { name: /Wörter/ }).click();
  await expect(page.getByText('953 Wörter in HSK 3')).toBeVisible();
  await page.screenshot({ path: 'e2e/screens/themen.png' });
  await page.getByRole('button', { name: /^Essen & Trinken, \d+ Wörter/ }).click();
  await expect(page.getByText(/^\d+ Wörter$/)).toBeVisible();
  await page.getByRole('button', { name: 'Zurück zur Übersicht' }).click();
  await page.getByRole('button', { name: /^Alle Wörter, 953 Wörter/ }).click();
  await expect(page.getByText(/^953 Wörter/)).toBeVisible();
  // Alphabetisch nach Pinyin (Feedback #95): 爱心 ài xīn vor 安排 ān pái vor 按 àn.
  const order = await page.getByRole('button', { name: /^(爱心|安排|按), / }).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')?.split(',')[0]));
  expect(order).toEqual(['爱心', '安排', '按']);
  // Filter „offen“: am Anfang ist alles offen.
  await page.getByRole('radio', { name: /^953 offen/ }).click();
  await expect(page.getByText(/^953 Wörter/)).toBeVisible();
  await page.getByRole('radio', { name: /^0 sicher/ }).click();
  await expect(page.getByText('Hier ist gerade nichts')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Suchfeld leert sich per Knopf und auf dem Weg zurück zur Übersicht', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page);
  await page.goto('/words');
  const field = page.getByLabel('Wörter suchen');
  await field.pressSequentially('mao');
  await expect(page.getByRole('button', { name: /^猫, māo/ })).toBeVisible();
  await page.getByRole('button', { name: 'Suche löschen' }).click();
  await expect(field).toHaveValue('');
  await expect(page.getByText('506 Wörter in HSK 1')).toBeVisible();
  await page.keyboard.type('cha'); // ohne noch einmal ins Feld zu tippen
  await expect(page.getByRole('button', { name: /^茶, chá/ })).toBeVisible();
  await page.getByRole('button', { name: 'Zurück zur Übersicht' }).click();
  await expect(field).toHaveValue('');
  await expect(page.getByText('506 Wörter in HSK 1')).toBeVisible();
  // Pinyin bleibt, wie man es tippt: Die Tastatur verbessert nichts und beginnt nicht groß.
  await expect(field).toHaveAttribute('autocapitalize', 'none');
  await expect(field).toHaveAttribute('autocorrect', 'off');
  expect(errors).toEqual([]);
});

test('Stand zeigt Wortschatz je Stufe und Verlauf', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page);
  await page.goto('/words');
  await page.getByPlaceholder(/Suchen/).fill('Tee');
  await page.getByRole('button', { name: 'Merken', exact: true }).first().click();
  await page.goto('/me');
  await expect(page.getByText('Wortschatz')).toBeVisible();
  await expect(page.getByText('Heute', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^茶, chá, am Lernen/ })).toBeVisible();
  await expect(page.getByText('1 von 506 gelernt')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Ich: Ein Tippen irgendwo in die Zeile schaltet um, auch auf dem Schalter selbst', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page);
  await page.goto('/me');
  const row = page.getByRole('switch', { name: /^Deutsche Übersetzung immer zeigen/ });
  await expect(row).not.toBeChecked();
  await page.getByText('Deutsche Übersetzung immer zeigen').click();
  await expect(row).toBeChecked();
  const box = (await row.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(48);
  await page.mouse.click(box.x + box.width - 20, box.y + box.height / 2);
  await expect(row).not.toBeChecked();
  expect(errors).toEqual([]);
});

test('Ich: Hell oder dunkel wählen, ganzer Verlauf auf eigener Seite', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page);
  await page.goto('/words');
  await page.getByPlaceholder(/Suchen/).fill('Tee');
  await page.getByRole('button', { name: 'Merken', exact: true }).first().click();
  await page.goto('/me');
  // Kurzer Verlauf ohne Mehr/Weniger-Knopf, der die Seite springen lässt.
  await expect(page.getByRole('button', { name: /Mehr zeigen|Weniger zeigen/ })).toHaveCount(0);
  // Hintergrund der Seite: erster Vorfahr der Überschrift mit eigener Farbe.
  const bg = () => page.getByText('Mein Fortschritt').evaluate((el) => {
    let n: HTMLElement | null = el as HTMLElement;
    while (n && getComputedStyle(n).backgroundColor === 'rgba(0, 0, 0, 0)') n = n.parentElement;
    return n ? getComputedStyle(n).backgroundColor : '';
  });
  await page.getByRole('radio', { name: 'Dunkel' }).click();
  await expect.poll(bg).toBe('rgb(23, 18, 15)');
  await page.getByRole('radio', { name: 'Hell' }).click();
  await expect.poll(bg).toBe('rgb(255, 253, 250)');
  // Wahl bleibt nach Neuladen.
  await page.getByRole('radio', { name: 'Dunkel' }).click();
  await expect.poll(bg).toBe('rgb(23, 18, 15)');
  await page.waitForTimeout(200);
  await page.reload();
  await expect.poll(bg).toBe('rgb(23, 18, 15)');
  await page.getByRole('radio', { name: 'Automatisch' }).click();
  await page.goto('/verlauf');
  await expect(page.getByText('Heute', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^茶, chá, am Lernen/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('Wiederholen: vor und zurück springen, Übersprungene bleiben fällig', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page);
  await page.goto('/words');
  for (const q of ['Tee', 'Wasser']) {
    await page.getByPlaceholder(/Suchen/).fill(q);
    await page.getByRole('button', { name: 'Merken', exact: true }).first().click();
    await settle(page);
  }
  await page.goto('/review');
  await expect(page.getByText('1 von 2')).toBeVisible();
  await page.getByRole('button', { name: 'Wort überspringen' }).click();
  await expect(page.getByText('2 von 2')).toBeVisible();
  await page.getByRole('button', { name: 'Vorheriges Wort' }).click();
  await expect(page.getByText('1 von 2')).toBeVisible();
  await page.getByText('Aufdecken', { exact: true }).click();
  await settle(page); // „Gewusst“ steht dort, wo eben noch „Aufdecken“ stand
  await page.getByText('Gewusst').click();
  await expect(page.getByText('2 von 2')).toBeVisible();
  await page.getByRole('button', { name: 'Vorheriges Wort' }).click();
  await expect(page.getByText('Schon bewertet: gewusst')).toBeVisible();
  await page.getByRole('button', { name: 'Nächstes Wort' }).click();
  await settle(page);
  await page.getByRole('button', { name: 'Wort überspringen' }).click();
  await expect(page.getByText(/1 übersprungen/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('Einstellungen bleiben nach dem Neuladen erhalten', async ({ page }) => {
  await onboard(page);
  await page.goto('/me');
  await page.getByText('Sehr groß').click();
  await page.getByRole('radio', { name: 'HSK 3' }).click();
  // Die Auswahl speichert einen Moment nach der Bewegung der Markierung (Segmented in kit.tsx).
  await page.waitForTimeout(200);
  await page.reload();
  await page.goto('/');
  await expect(page.getByText(/^HSK 3: 0 von \d+$/)).toBeVisible();
});

// Ohne Spracherkennung im Browser: dann reicht das Lesen für das Siegel.
const noRecognition = (page: Page) => page.addInitScript(() => {
  const w = window as unknown as Record<string, unknown>;
  delete w.SpeechRecognition; delete w.webkitSpeechRecognition;
});

test('Siegel nur, wenn jeder Satz einmal nachgesprochen wurde', async ({ page }) => {
  const errors = watchErrors(page);
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    w.webkitSpeechRecognition ??= function SpeechRecognition() {};
  });
  await onboard(page);
  await page.goto('/speak/h1-wang-jia');
  await clickTimes(page.getByText(/Satz überspringen|Weiter zum Quiz/).filter({ visible: true }), 7);
  await expect(page.getByText('Noch 7 Sätze fehlen')).toBeVisible();
  await expect(page.getByText('Siegel verdient')).toHaveCount(0);
  await page.getByRole('button', { name: 'Zu Satz 1' }).click();
  await expect(page.getByText('Nachsprechen 1/7')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Abschluss stempelt ein Siegel ins Siegelbuch', async ({ page }) => {
  const errors = watchErrors(page);
  await noRecognition(page);
  await onboard(page);
  await expect(page.getByText(/^HSK 1: 0 von \d+$/)).toBeVisible();
  await page.goto('/speak/h1-wang-jia');
  await clickTimes(page.getByText(/Satz überspringen|Weiter zum Quiz/).filter({ visible: true }), 7);
  while (await page.getByText(/Frage \d+ von/).filter({ visible: true }).count()) {
    await page.getByTestId('quiz-option').first().click();
    await page.getByText(/Nächste Frage|Fertig/).filter({ visible: true }).click();
  }
  await expect(page.getByText('Siegel verdient')).toBeVisible();
  await expect(page.getByLabel('Siegel 家')).toBeVisible();
  await page.getByText('Zur Startseite').click();
  await expect(page.getByText(/^HSK 1: 1 von \d+$/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Wang Mings Familie, gelesen' })).toBeVisible();
  expect(errors).toEqual([]);
});


test('Vorlesen nutzt die mitgelieferte Aufnahme', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page);
  await page.goto('/lesson/h1-wang-jia');
  // Standard „Langsam“: die vorab gedehnte Datei des ganzen Texts (ADR 0005, Nachtrag 18.12.).
  const slow = page.waitForRequest((r) => /\.ogg(\?|$)/.test(r.url()));
  await page.getByRole('button', { name: 'Satz 1 anhören' }).click();
  expect((await slow).url()).toMatch(/audio\/f\/l\/h1-wang-jia\./);
  // Langsam aus, während der Satz läuft: er beginnt gleich mit der normalen Aufnahme neu.
  await expect(page.getByRole('button', { name: 'Satz 1 stoppen' })).toBeVisible();
  const normal = page.waitForRequest((r) => /\.ogg(\?|$)/.test(r.url()));
  await page.getByRole('checkbox', { name: 'Langsam' }).click();
  expect((await normal).url()).toMatch(/audio\/f\/.*h1-wang-jia-0/);
  expect(errors).toEqual([]);
});

test('Wort antippen spielt seinen Abschnitt der Wort-Aufnahme', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page);
  await page.goto('/lesson/h1-wang-jia');
  await expect(page.getByText('王明的家').first()).toBeVisible();
  const audio = page.waitForRequest((r) => /audio\/f\/.*words/.test(r.url()));
  await page.getByRole('button', { name: '家, jiā', exact: true }).first().click();
  await audio;
  await page.getByRole('button', { name: 'Anhören', exact: true }).click();
  await page.waitForTimeout(800);
  expect(errors).toEqual([]);
});

test('Wortliste: auch Wörter ohne Text haben eine Aufnahme', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page);
  await page.goto('/words');
  await page.getByPlaceholder(/Suchen/).fill('号');
  // 号 (hào, HSK 1) kommt in keinem Text vor: früher Gerätestimme, jetzt Ausschnitt aus words.ogg.
  const audio = page.waitForRequest((r) => /audio\/f\/.*words/.test(r.url()));
  await page.getByRole('button', { name: /^号, hào/ }).first().click();
  await audio;
  expect(errors).toEqual([]);
});

test('Mitlesen: beim Vorlesen wird das gesprochene Wort markiert', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page);
  await page.goto('/lesson/h1-wang-jia');
  await page.getByRole('button', { name: 'Vorlesen' }).click();
  await expect(page.getByTestId('spoken-word')).toHaveCount(1, { timeout: 5000 });
  await page.screenshot({ path: 'e2e/screens/mitlesen.png' });
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByTestId('spoken-word')).toHaveCount(0);
  // Nach der Pause geht es am selben Satz weiter.
  await expect(page.getByRole('button', { name: 'Weiter vorlesen' }).or(page.getByRole('button', { name: 'Vorlesen' }))).toBeVisible();
  expect(errors).toEqual([]);
});

test('Einzelnen Satz anhören lässt sich wieder stoppen, neue Wörter sind erklärt', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page);
  await page.goto('/lesson/h1-wang-jia');
  await expect(page.getByText(/Rot unterstrichen = neues Wort/)).toBeVisible();
  await page.getByRole('button', { name: 'Satz 2 anhören' }).click();
  // Während der Satz läuft: Knopf am Satz und unten zeigen „stoppen“.
  await expect(page.getByRole('button', { name: 'Satz 2 stoppen' })).toBeVisible();
  await page.getByRole('button', { name: 'Stopp', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Satz 2 anhören' })).toBeVisible();
  await expect(page.getByTestId('spoken-word')).toHaveCount(0);
  // Auch der Knopf am Satz selbst stoppt.
  await page.getByRole('button', { name: 'Satz 2 anhören' }).click();
  await page.getByRole('button', { name: 'Satz 2 stoppen' }).click();
  await expect(page.getByRole('button', { name: 'Satz 2 anhören' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('Stimme lässt sich wechseln und spielt eine Probe', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page);
  await page.goto('/me');
  const audio = page.waitForRequest((r) => /audio\/m\/.*h1-wang-jia-0/.test(r.url()));
  await page.getByRole('radio', { name: 'Mann' }).click();
  await audio;
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Mann' })).toBeChecked();
  expect(errors).toEqual([]);
});

test('Tablet: Inhalt bleibt eine mittige Spalte', async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 960, height: 800 });
  await onboard(page);
  const box = await page.getByText('Lektion starten').boundingBox();
  expect(box).not.toBeNull();
  // Spalte höchstens 720 dp (maxContentWidth), mittig: Knopf beginnt rechts von (960 - 720) / 2. Laptop: laptop.spec.ts.
  expect(box!.x).toBeGreaterThan(120);
  expect(box!.x + box!.width).toBeLessThan(840);
  await expect(page.getByTestId('side-nav')).toHaveCount(0);
  expect(errors).toEqual([]);
});

// Zieht einen Strich im Schreibfeld; Punkte relativ zur Feldgröße (0 bis 1, y nach unten).
async function stroke(page: Page, from: [number, number], to: [number, number]) {
  const box = (await page.getByTestId('write-pad').boundingBox())!;
  const at = ([x, y]: [number, number]) => [box.x + x * box.width, box.y + y * box.height] as const;
  const [x0, y0] = at(from); const [x1, y1] = at(to);
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  for (let k = 1; k <= 12; k++) await page.mouse.move(x0 + ((x1 - x0) * k) / 12, y0 + ((y1 - y0) * k) / 12);
  await page.mouse.up();
}

test('Schreiben: Zeichen Strich für Strich, falsche Richtung wird erkannt', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page);
  // Eigener Tab „Schreiben“: Runde starten oder ein Wort antippen.
  await page.getByRole('tab', { name: 'Schreiben' }).click();
  await expect(page.getByText('Übungsrunde')).toBeVisible();
  await page.screenshot({ path: 'e2e/screens/schreiben-tab.png' });
  await page.getByTestId('write-round').click();
  await expect(page.getByTestId('write-pad')).toBeVisible();
  await expect(page.getByText('Mit Vorlage')).toBeVisible();

  // Ein bestimmtes Wort direkt (so öffnet es auch das Wort-Fenster): 十
  await page.goBack();
  await page.goto('/write?w=%E5%8D%81');
  const pad = page.getByTestId('write-pad');
  await expect(pad).toBeVisible();
  await expect(page.getByTestId('write-message')).toHaveText('Strich 1 von 2');
  // Waagrecht, aber von rechts nach links: falsche Richtung
  await stroke(page, [0.91, 0.41], [0.11, 0.45]);
  await expect(page.getByTestId('write-message')).toContainText(/Richtung/);
  await stroke(page, [0.11, 0.45], [0.91, 0.41]);
  await expect(page.getByTestId('write-message')).toHaveText('Strich 2 von 2');
  await stroke(page, [0.45, 0.09], [0.5, 0.91]);
  await expect(page.getByText('Ein Fehlversuch')).toBeVisible();
  await page.screenshot({ path: 'e2e/screens/write.png' });
  await page.getByText('Fertig', { exact: true }).click();
  expect(errors).toEqual([]);
});

test('Startseite: Thema wählen im Blatt, Lektion bleibt stehen', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page, 'HSK 3');
  // Ohne Zutun bleibt dieselbe Lektion (früher sprang sie bei jedem Neuzeichnen).
  const title = await page.getByTestId('start-lesson').locator('xpath=..').innerText();
  await page.getByRole('tab', { name: 'Wörter' }).click();
  await page.getByRole('tab', { name: 'Lesen' }).click();
  expect(await page.getByTestId('start-lesson').locator('xpath=..').innerText()).toBe(title);
  await page.getByRole('button', { name: /^Thema: zufällig/ }).click();
  await expect(page.getByText('Geschichte wählen', { exact: true })).toBeVisible();
  await expect(page.getByText(/von \d+ neu/)).toHaveCount(0);
  await page.screenshot({ path: 'e2e/screens/thema-blatt.png' });
  // Thema antippen zeigt seine Geschichten.
  await page.getByRole('radio', { name: /^Essen & Trinken/ }).click();
  await expect(page.getByRole('button', { name: 'Zufällig aus diesem Thema' })).toBeVisible();
  await page.screenshot({ path: 'e2e/screens/thema-geschichten.png' });
  await page.getByRole('button', { name: 'Zufällig aus diesem Thema' }).click();
  await expect(page.getByText('Thema: Essen & Trinken')).toBeVisible();
  // Eine Geschichte direkt öffnen.
  await page.getByRole('button', { name: /^Thema: Essen/ }).click();
  await page.getByRole('radio', { name: /^Freizeit & Hobbys/ }).click();
  await settle(page);
  await page.getByTestId('story').first().click();
  await expect(page.getByRole('button', { name: 'Vorlesen' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('Startseite: „Zufällig“ bringt bei jedem Antippen eine neue Geschichte', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page, 'HSK 3');
  const lesson = page.getByTestId('start-lesson').locator('xpath=..');
  const seen = [await lesson.innerText()];
  // „Zufällig“ ist von Anfang an gewählt. Früher passierte beim erneuten Antippen nichts.
  for (let i = 0; i < 5; i++) {
    await page.getByRole('button', { name: /^Thema: zufällig/ }).click();
    await page.getByRole('radio', { name: /^Zufällig/ }).click();
    await expect(page.getByText('Geschichte wählen', { exact: true })).toHaveCount(0);
    seen.push(await lesson.innerText());
  }
  expect(new Set(seen).size).toBe(6);
  // Auch „Zufällig aus diesem Thema“ wechselt jedes Mal.
  let before = seen[5];
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: /^Thema: / }).click();
    await page.getByRole('radio', { name: /^Essen & Trinken/ }).click();
    await settle(page);
    await page.getByRole('button', { name: 'Zufällig aus diesem Thema' }).click();
    await expect(page.getByText('Thema: Essen & Trinken')).toBeVisible();
    const now = await lesson.innerText();
    expect(now).not.toBe(before);
    before = now;
  }
  // Die gezogene Geschichte bleibt beim Tab-Wechsel stehen, und „Lektion starten“ öffnet genau sie.
  await page.getByRole('tab', { name: 'Wörter' }).click();
  await page.getByRole('tab', { name: 'Lesen' }).click();
  expect(await lesson.innerText()).toBe(before);
  await page.getByTestId('start-lesson').click();
  await expect(page.getByRole('button', { name: 'Vorlesen' })).toBeVisible();
  const title = before.split('\n').find((x) => /^\p{Script=Han}+$/u.test(x.trim()))!;
  await expect(page.getByText(title.trim()).filter({ visible: true }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('Wortliste: richtige Wörter im Thema, Stufenwechsel und „Meine“ ohne verstecktes Thema', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page);
  await page.goto('/words');
  await page.getByRole('button', { name: /^Zeit & Datum, \d+ Wörter/ }).click();
  await expect(page.getByText('今天', { exact: true })).toBeVisible();
  // 的 ist ein kleines Grammatikwort und gehört nicht zu „Zeit“ (früher falsch einsortiert).
  await expect(page.getByText('的', { exact: true })).toHaveCount(0);
  // Stufe wechseln: Thema bleibt, Liste zeigt die Wörter der neuen Stufe.
  await page.getByRole('radio', { name: 'HSK 2' }).click();
  await expect(page.getByText('Zeit & Datum', { exact: true })).toBeVisible();
  // 周末 steht fast am Ende, und die Liste zeichnet nur ein paar Bildschirme voraus. Also hinunterrollen.
  const late = page.getByText('周末', { exact: true });
  for (let i = 0; i < 8 && !(await late.count()); i++) { await page.mouse.wheel(0, 1000); await page.waitForTimeout(200); }
  await expect(late).toBeVisible();
  // „Meine“ zeigt alle eigenen Wörter, nicht nur das Thema von vorher.
  await page.mouse.wheel(0, -20000);
  await page.getByText(/^Meine \(/).click();
  await expect(page.getByText('Noch keine eigenen Wörter')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Schreiben: Wort suchen (auch mit Tippfehler) und nach Thema wählen', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page);
  await page.getByRole('tab', { name: 'Schreiben' }).click();
  await page.getByRole('button', { name: 'Thema: alle' }).click();
  await page.getByRole('radio', { name: /^Familie & Menschen/ }).click();
  await expect(page.getByRole('button', { name: /^人, rén/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^的, de/ })).toHaveCount(0);
  await page.getByLabel('Wort zum Schreiben suchen').fill('Kaze');
  await expect(page.getByText(/Treffer in allen Stufen/)).toBeVisible();
  await expect(page.getByRole('button', { name: /^猫, māo/ })).toBeVisible();
  await page.screenshot({ path: 'e2e/screens/schreiben-suche.png' });
  await page.getByRole('button', { name: /^猫, māo/ }).click();
  await expect(page.getByTestId('write-pad')).toBeVisible();
  expect(errors).toEqual([]);
});

/** Scrollt, bis der Pfeil nach oben da ist: Direkt nach dem Nachladen einer Liste reicht ein Dreh am Rad nicht immer. */
async function wheelUntil(page: Page, testId: string) {
  const top = page.getByTestId(testId);
  for (let i = 0; i < 10 && !(await top.count()); i++) { await page.mouse.wheel(0, 3000); await page.waitForTimeout(200); }
  await expect(top).toBeVisible();
}

test('Lange Listen: Schreiben lädt beim Scrollen nach, Pfeil und Tab bringen nach oben', async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 412, height: 860 });
  await onboard(page);
  await page.getByRole('tab', { name: 'Schreiben' }).click();
  await expect(page.getByRole('button', { name: 'Mehr zeigen' })).toHaveCount(0);
  // Bis ans Ende scrollen: weitere Kacheln kommen von selbst (am Anfang 36, 大学 dà xué kommt erst danach).
  const later = page.getByRole('button', { name: /^大学, dà xué/ });
  await expect(later).toHaveCount(0);
  await page.mouse.move(200, 500);
  for (let i = 0; i < 6 && !(await later.count()); i++) { await page.mouse.wheel(0, 3000); await page.waitForTimeout(200); }
  await expect(later).toHaveCount(1);
  await wheelUntil(page, 'write-top');
  await page.screenshot({ path: 'e2e/screens/liste-nach-oben.png' });
  // Tab „Schreiben“ nochmal antippen bringt nach oben, wie in Instagram oder Spotify.
  await page.getByRole('tab', { name: 'Schreiben' }).click();
  await expect(page.getByText('Übungsrunde')).toBeInViewport();
  await expect(page.getByTestId('write-top')).toHaveCount(0);

  // Wörter: Pfeil nach oben in der langen Liste.
  await page.goto('/words');
  await page.getByRole('button', { name: /^Alle Wörter, \d+ Wörter/ }).click();
  await page.mouse.move(200, 500);
  await wheelUntil(page, 'words-top');
  await page.getByTestId('words-top').click();
  await expect(page.getByText('Alle Wörter HSK 1')).toBeInViewport();
  expect(errors).toEqual([]);
});

test('Sagen & Fabeln: Thema wählen und den Frosch im Brunnen öffnen', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page, 'HSK 3');
  await page.getByRole('button', { name: /^Thema: zufällig/ }).click();
  await page.getByRole('radio', { name: /^Sagen & Fabeln, 5 Geschichten/ }).click();
  await expect(page.getByTestId('story')).toHaveCount(5);
  await page.getByTestId('story').filter({ hasText: 'Der Frosch im Brunnen' }).click();
  await expect(page).toHaveURL(/\/lesson\/h3-jing-di-zhi-wa$/);
  await expect(page.getByText('Sagen & Fabeln').filter({ visible: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('Ich: Quellen und Lizenzen mit aufklappbarem Lizenztext', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page);
  await page.goto('/me');
  await page.getByText('Quellen und Lizenzen').filter({ visible: true }).click();
  await expect(page.getByText('HanDeDict', { exact: true })).toBeVisible();
  await expect(page.getByText('Kokoro v1.1-zh')).toBeVisible();
  await page.screenshot({ path: 'e2e/screens/lizenzen.png' });
  await page.getByText('Arphic Public License', { exact: true }).click();
  await expect(page.getByText('ARPHIC PUBLIC LICENSE', { exact: true })).toBeVisible();
  // In Absätzen: Ein Text, der höher ist als der Bildschirm, hält die Vorlesefunktion auf Android auf.
  await page.getByText('Apache License 2.0', { exact: true }).click();
  const parts = page.getByText(/Licensor|Derivative Works|Contribution/);
  await expect(parts.first()).toBeVisible();
  const heights = await parts.evaluateAll((all) => all.map((e) => e.getBoundingClientRect().height));
  expect(heights.length).toBeGreaterThan(5);
  expect(Math.max(...heights)).toBeLessThan(page.viewportSize()!.height);
  expect(errors).toEqual([]);
});

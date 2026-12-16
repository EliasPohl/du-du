import { expect, test, type Page } from '@playwright/test';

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
  await page.getByText("Los geht's").click();
  await page.getByRole('button', { name: 'Einführung überspringen' }).click();
  await expect(page.getByText('Lektion starten')).toBeVisible();
}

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
  await page.getByText('Lektion starten').click();
  await expect(page.getByText('王明的家').filter({ visible: true })).toBeVisible();
  await expect(page.getByText('jiào').first()).toBeVisible();
  await page.getByText('Übersetzung zeigen').first().click();
  await expect(page.getByText('Ich heiße Wang Ming.')).toBeVisible();
  await page.getByRole('button', { name: '猫, māo', exact: true }).click();
  await expect(page.getByText('Katze', { exact: true })).toBeVisible();
  await expect(page.getByText(/HSK 2, neu/)).toBeVisible();
  await page.screenshot({ path: 'e2e/screens/lesson-word.png' });
  expect(errors).toEqual([]);
});

test('Wort-Fenster zeichnet die Strichfolge', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page);
  await page.getByText('Lektion starten').click();
  await expect(page.getByText('王明的家').filter({ visible: true })).toBeVisible();
  await page.getByRole('button', { name: '猫, māo', exact: true }).click();
  const so = page.getByTestId('strichfolge');
  await expect(so).toBeVisible();
  await expect(page.getByText('Strichfolge, 11 Striche')).toBeVisible();
  await expect(so.locator('svg')).toHaveCount(1);
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'e2e/screens/strichfolge.png' });
  await page.getByRole('button', { name: 'Strichfolge nochmal zeigen' }).click();
  expect(errors).toEqual([]);
});

test('Einführung nach der Stufenwahl, später unter Stand wieder aufrufbar', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await page.getByText('HSK 2', { exact: true }).click();
  await page.getByText("Los geht's").click();
  await expect(page.getByText('Kurze Einführung')).toBeVisible();
  for (const title of ['Lesen', 'Hören', 'Nachsprechen']) {
    await expect(page.getByLabel(new RegExp(`Seite \\d von 4: ${title}`))).toBeVisible();
    await page.getByRole('button', { name: 'Weiter' }).click();
  }
  await expect(page.getByText('Dranbleiben', { exact: true })).toBeInViewport();
  await page.screenshot({ path: 'e2e/screens/einfuehrung.png' });
  await page.getByRole('button', { name: "Los geht's" }).click();
  await expect(page.getByText('Lektion starten')).toBeVisible();
  await page.goto('/me');
  await page.getByRole('button', { name: 'Einführung ansehen' }).click();
  await expect(page.getByText('Kurze Einführung')).toBeVisible();
  await page.getByRole('button', { name: 'Einführung überspringen' }).click();
  await expect(page.getByText('Mein Stand')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Pinyin lässt sich in drei Stufen umschalten', async ({ page }) => {
  await onboard(page);
  await page.getByText('Lektion starten').click();
  await page.getByText('Pinyin', { exact: true }).click();
  await expect(page.getByText('Pinyin: neu')).toBeVisible();
  await page.getByText('Pinyin: neu').click();
  await expect(page.getByText('Ohne Pinyin')).toBeVisible();
  await expect(page.getByText('jiào')).toHaveCount(0);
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
  await expect(page.getByText(/^\d+ Wörter\. Antippen/)).toBeVisible();
  await page.getByRole('button', { name: 'Zurück zur Übersicht' }).click();
  await page.getByRole('button', { name: /^Alle Wörter, 953 Wörter/ }).click();
  await expect(page.getByText(/^953 Wörter/)).toBeVisible();
  // Filter „offen“: am Anfang ist alles offen.
  await page.getByRole('radio', { name: /^953 offen/ }).click();
  await expect(page.getByText(/^953 Wörter/)).toBeVisible();
  await page.getByRole('radio', { name: /^0 sicher/ }).click();
  await expect(page.getByText('Hier ist gerade nichts')).toBeVisible();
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
  await expect(page.getByText('Heute')).toBeVisible();
  await expect(page.getByRole('button', { name: /^茶, chá, am Lernen/ })).toBeVisible();
  await expect(page.getByText('1 von 506 gelernt')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Wiederholen: vor und zurück springen, Übersprungene bleiben fällig', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page);
  await page.goto('/words');
  for (const q of ['Tee', 'Wasser']) {
    await page.getByPlaceholder(/Suchen/).fill(q);
    await page.getByRole('button', { name: 'Merken', exact: true }).first().click();
  }
  await page.goto('/review');
  await expect(page.getByText('1 von 2')).toBeVisible();
  await page.getByRole('button', { name: 'Wort überspringen' }).click();
  await expect(page.getByText('2 von 2')).toBeVisible();
  await page.getByRole('button', { name: 'Vorheriges Wort' }).click();
  await expect(page.getByText('1 von 2')).toBeVisible();
  await page.getByText('Aufdecken', { exact: true }).click();
  await page.getByText('Gewusst').click();
  await expect(page.getByText('2 von 2')).toBeVisible();
  await page.getByRole('button', { name: 'Vorheriges Wort' }).click();
  await expect(page.getByText('Schon bewertet: gewusst')).toBeVisible();
  await page.getByRole('button', { name: 'Nächstes Wort' }).click();
  await page.getByRole('button', { name: 'Wort überspringen' }).click();
  await expect(page.getByText(/1 übersprungen/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('Einstellungen bleiben nach dem Neuladen erhalten', async ({ page }) => {
  await onboard(page);
  await page.goto('/me');
  await page.getByText('Sehr groß').click();
  await page.getByRole('radio', { name: 'HSK 3' }).click();
  await page.reload();
  await page.goto('/');
  await expect(page.getByText(/^HSK 3: 0 von \d+$/)).toBeVisible();
});

test('Abschluss stempelt ein Siegel ins Siegelbuch', async ({ page }) => {
  const errors = watchErrors(page);
  await onboard(page);
  await expect(page.getByText(/^HSK 1: 0 von \d+$/)).toBeVisible();
  await page.goto('/speak/h1-wang-jia');
  for (let i = 0; i < 7; i++) await page.getByText(/Satz überspringen|Weiter zum Quiz/).filter({ visible: true }).click();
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
  const audio = page.waitForRequest((r) => /\.ogg(\?|$)/.test(r.url()));
  await page.getByRole('button', { name: 'Satz 1 anhören' }).click();
  expect((await audio).url()).toMatch(/audio\/f\/.*h1-wang-jia-0/);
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
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByTestId('spoken-word')).toHaveCount(0);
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

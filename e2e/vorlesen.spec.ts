// Vorlesefunktion (TalkBack, VoiceOver, Issue #151): Jeder Bildschirm hält die Pflichtregeln der WCAG ein.
// Dazu eine eigene Regel: Auf dem Handy ersetzt der Name einer Taste alles, was auf ihr steht. Er muss es darum auch nennen.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { clickTimes, settle } from './seiten';
import { fakeSpeech, say } from './sprechen';

// Ohne Bewegung: Sonst misst man den Kontrast mitten im Einblenden.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const KEY = 'dudu.state.v1';
const AXE = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');

const card = (hanzi: string, fromText: string) => ({
  hanzi, fromText,
  card: { due: '2026-01-01T00:00:00Z', stability: 5, difficulty: 5, elapsed_days: 1, scheduled_days: 3, learning_steps: 0, reps: 3, lapses: 0, state: 2, last_review: '2025-12-28T00:00:00Z' },
});
/** Jemand, der schon etwas gelernt hat: ein Siegel, ein fälliges Wort, ein gemerktes Wort. */
const start = (page: Page, settings: object = {}, progress: object = {}) => page.addInitScript(([k, s]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, s); }, [KEY, JSON.stringify({
  settings: { level: 1, tourSeen: true, ...settings }, progress: { readTexts: ['h1-wang-jia'], ...progress }, cards: { 猫: card('猫', 'h1-wang-jia') }, starred: ['猫'],
})] as const);

async function problems(page: Page): Promise<string[]> {
  await page.waitForTimeout(500);
  if (!(await page.evaluate(() => 'axe' in window))) await page.evaluate(AXE);
  const found: string[] = [];
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.waitForTimeout(300);
    found.push(...await page.evaluate(async (look) => {
      const { axe } = window as unknown as { axe: { run(root: Document, o: object): Promise<{ violations: { id: string; nodes: { html: string; failureSummary: string }[] }[] }> } };
      const { violations } = await axe.run(document, {
        runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
        // Die Probe-Regel vergleicht Titel und Untertitel ohne Leerzeichen dazwischen und irrt sich. Dafür prüft die Regel unten.
        // Weiß auf Rot erreicht im Dunkeln 3 : 1 (große, fette Schrift), das prüft src/ui/__tests__/contrast.test.ts.
        rules: { 'label-content-name-mismatch': { enabled: false }, 'color-contrast': { enabled: look === 'hell' } },
      });
      return violations.flatMap((v) => v.nodes.map((n) => `${look}, ${v.id}: ${n.html.replace(/ (class|style)="[^"]*"/g, '').slice(0, 160)} ${n.failureSummary.split('\n')[1] ?? ''}`));
    }, colorScheme === 'dark' ? 'dunkel' : 'hell'));
  }
  found.push(...await page.evaluate(() => {
    // Symbole stehen als Zeichen aus dem privaten Bereich im Text, einzelne Zeichen (Siegel, Menü) sind Schmuck. Weiche Trennstriche (AD) sieht und hört niemand.
    const clean = (s: string) => s.replace(/[\u{AD}\u{E000}-\u{F8FF}\u{F0000}-\u{FFFFF}]/gu, '').replace(/\s+/g, ' ').trim().toLowerCase();
    const shown = (el: Element) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), out: string[] = [];
      while (walker.nextNode()) if (!walker.currentNode.parentElement!.closest('[aria-hidden=true]')) out.push(clean((walker.currentNode as Text).data));
      return out.filter((t) => [...t].length > 1);
    };
    const keys = '[role=button],[role=link],[role=radio],[role=checkbox],[role=switch],[role=tab],button,a';
    return [...document.querySelectorAll<HTMLElement>(keys)].filter((el) => el.offsetParent !== null && !el.closest('[aria-hidden=true]')).flatMap((el) => {
      const name = el.getAttribute('aria-label');
      if (name === null) return clean(el.textContent ?? '') ? [] : [`Taste ohne Namen: ${el.outerHTML.slice(0, 120)}`];
      // Der Lernstand steht im Namen genauer: „300 Wörter, 0 sicher, 1 am Lernen, 299 offen“.
      const missing = shown(el).filter((t) => !clean(name).includes(t) && !/^\d+ von \d+ gelernt$/.test(t));
      return missing.length ? [`„${name}“ verschweigt: ${missing.join(' ¦ ')}`] : [];
    });
  }));
  return found;
}

test('Einstieg und Einführung', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('radio', { name: 'HSK 1. Anfang: Familie, Zahlen, einfache Sätze' })).toBeVisible();
  expect(await problems(page)).toEqual([]);
  await page.getByText('HSK 1', { exact: true }).click();
  await expect(page.getByRole('radio', { name: /^HSK 1\./ })).toBeChecked();
  expect(await problems(page)).toEqual([]);
  await settle(page);
  await page.getByText("Los geht's").click();
  for (;;) {
    expect(await problems(page)).toEqual([]);
    if (await page.getByRole('button', { name: "Los geht's" }).count()) break;
    await settle(page);
    await page.getByRole('button', { name: 'Weiter', exact: true }).click();
  }
});

for (const path of ['/', '/words', '/schreiben', '/me', '/lesson/h1-wang-jia', '/write', '/verlauf', '/feedback', '/lizenzen']) {
  test(`Bildschirm ${path}`, async ({ page }) => {
    await start(page);
    await page.goto(path);
    expect(await problems(page)).toEqual([]);
  });
}

test('Geschichte: Jeder Satz nennt seinen ganzen Text, kein Satzzeichen steht allein', async ({ page }) => {
  await start(page);
  await page.goto('/lesson/h1-wang-jia');
  const sentence = page.getByRole('group', { name: 'Satz 1. 我叫王明。', exact: true });
  await expect(sentence).toBeVisible();
  const heard = await sentence.ariaSnapshot();
  expect(heard).toContain('button "王明, Wáng Míng"');
  expect(heard).not.toContain('- text:');
});

test('Wortliste: Der Stern ist eine eigene Taste, und zum Wort gehören Stufe und Lernstand', async ({ page }) => {
  await start(page);
  await page.goto('/words');
  await page.getByPlaceholder(/suchen/i).fill('katze');
  await expect(page.getByRole('button', { name: /^猫, māo, HSK 2, Katze.*, am Lernen$/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Nicht mehr merken', exact: true })).toBeVisible();
  expect(await problems(page)).toEqual([]);
});

test('Wort antippen und Thema wählen', async ({ page }) => {
  await start(page);
  await page.goto('/lesson/h1-wang-jia');
  await page.getByTestId('inline-word').first().click();
  await expect(page.getByTestId('word-sheet')).toBeVisible();
  expect(await problems(page)).toEqual([]);
  await page.goto('/');
  await page.getByRole('button', { name: /^Thema: zufällig/ }).click();
  await expect(page.getByRole('radio', { name: /^Zufällig/ })).toBeVisible();
  expect(await problems(page)).toEqual([]);
});

test('Wiederholen: Die Vorderseite nennt das Wort, die Rückseite lässt sich einzeln vorlesen', async ({ page }) => {
  await start(page);
  await page.goto('/review');
  await expect(page.getByRole('progressbar', { name: 'Wort 1 von 1' })).toBeVisible();
  expect(await problems(page)).toEqual([]);
  await page.getByRole('button', { name: '猫. Weißt du es? Dann tippe zum Aufdecken.' }).click();
  await expect(page.getByText('māo', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^猫/ })).toHaveCount(0);
  expect(await problems(page)).toEqual([]);
});

test('Nachsprechen: Das Ergebnis wird angesagt, während der Aufnahme bleibt es still', async ({ page }) => {
  await fakeSpeech(page);
  await start(page);
  await page.goto('/speak/h1-wang-jia');
  await expect(page.getByRole('progressbar', { name: 'Satz 1 von 7' })).toBeVisible();
  // Den Satz liest sie am Stück, erst die Zeichen, dann das Pinyin.
  await expect(page.getByRole('group', { name: /^我叫王明。 wǒ jiào / })).toBeVisible();
  expect(await problems(page)).toEqual([]);
  await page.getByTestId('mic').click();
  await expect(page.getByRole('button', { name: 'Aufnahme beenden' })).toBeVisible();
  await say(page, '我叫忘');
  await expect(page.getByTestId('ansage')).toHaveText('');
  await page.evaluate(() => (window as unknown as { __end(): void }).__end());
  await expect(page.getByTestId('ansage')).toHaveText('Weiter üben. 63 Prozent. Hör dir den Satz noch einmal langsam an und sprich mit.');
  expect(await problems(page)).toEqual([]);
});

test('Verstehen: Nach dem Antippen sagt die Vorlesefunktion, ob es stimmt', async ({ page }) => {
  // Ohne Spracherkennung reicht das Lesen.
  await page.addInitScript(() => { const w = window as unknown as Record<string, unknown>; delete w.SpeechRecognition; delete w.webkitSpeechRecognition; });
  await start(page);
  await page.goto('/speak/h1-wang-jia');
  await clickTimes(page.getByText(/Satz überspringen|Weiter zum Quiz/).filter({ visible: true }), 7);
  await expect(page.getByRole('progressbar', { name: /^Frage 1 von \d$/ })).toBeVisible();
  expect(await problems(page)).toEqual([]);
  await page.getByTestId('quiz-option').first().click();
  await expect(page.getByTestId('ansage')).toHaveText(/^(Richtig\.|Noch nicht richtig\. Richtig ist: .+)$/);
  await expect(page.getByRole('button', { name: /, richtig$/ })).toHaveCount(1);
  expect(await problems(page)).toEqual([]);
});

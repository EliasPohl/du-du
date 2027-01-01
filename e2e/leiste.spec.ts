// Handys mit drei Tasten am unteren Rand: Die Leiste ist 48 dp hoch und liegt über der App. Rollt man ans Ende, darf nichts dahinter liegen (Issue #165).
import { expect, test, type Page } from '@playwright/test';

const BAR = 48;
test.use({ viewport: { width: 360, height: 760 } });

let patched = 0;
test.beforeEach(async ({ page }) => {
  // Im Browser gibt Expo Router für die Leiste fest 0 vor. Bleibt `patched` bei 0, hat sich das Programm geändert und der Test sähe nichts.
  patched = 0;
  await page.route(/_expo\/static\/js\/.*\.js/, async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/Object\.freeze\(\{top:0,right:0,bottom:0,left:0\}\)/g, () => { patched++; return `Object.freeze({top:0,right:0,bottom:${BAR},left:0})`; });
    await route.fulfill({ response, body });
  });
  await page.addInitScript(() => {
    if (localStorage.getItem('dudu.state.v1')) return;
    const card = { due: '2026-01-01T00:00:00Z', stability: 5, difficulty: 5, elapsed_days: 1, scheduled_days: 3, learning_steps: 0, reps: 3, lapses: 0, state: 2, last_review: '2025-12-28T00:00:00Z' };
    localStorage.setItem('dudu.state.v1', JSON.stringify({
      settings: { level: 1, tourSeen: true, speech: true }, progress: { readTexts: ['h1-zao-shang'] }, starred: [],
      cards: { 猫: { hanzi: '猫', fromText: 'h1-wang-jia', card } },
    }));
  });
});

/** Rollt alles ans Ende und nennt, was dann noch in die Leiste ragt. Gezählt werden Knöpfe, Felder und Text. */
async function behindBar(page: Page) {
  expect(patched).toBeGreaterThan(0);
  return page.evaluate(async (bar) => {
    const shown = (el: Element) => el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    // Listen laden beim Rollen nach, auf langsamen Rechnern auch später: rollen, bis fünf Runden lang alles gleich bleibt.
    for (let still = 0, before = '', round = 0; still < 5 && round < 100; round++) {
      let now = '';
      for (const el of document.querySelectorAll('*')) {
        if (el.scrollHeight <= el.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(el).overflowY)) continue;
        el.scrollTop = el.scrollHeight;
        now += `${el.scrollHeight} ${Math.round(el.scrollTop)},`;
      }
      still = now === before ? still + 1 : 0;
      before = now;
      await new Promise((r) => setTimeout(r, 60));
    }
    const edge = innerHeight - bar, found = new Set<string>();
    const check = (r: DOMRect, name: string) => { if (r.width && r.height && r.bottom > edge + 0.5 && r.top < innerHeight) found.add(`${name.trim().slice(0, 40)}: ${Math.round(r.bottom - edge)}`); };
    for (const el of document.querySelectorAll('button, a, input, textarea, [role=button], [role=tab], [role=radio], [role=switch], [role=link]')) {
      if (shown(el)) check(el.getBoundingClientRect(), el.getAttribute('aria-label') ?? el.textContent ?? '');
    }
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = texts.nextNode(); node; node = texts.nextNode()) {
      if (!node.textContent?.trim() || !node.parentElement || !shown(node.parentElement)) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) check(r, node.textContent);
    }
    return [...found];
  }, BAR);
}

/** Seite und ein Text aus ihrem Inhalt: Einer aus den Reitern unten oder der Kopfzeile wäre schon da, bevor die Seite steht. */
const PAGES: [string, string | RegExp][] = [
  ['/', 'Zeichen schreiben'], ['/words', 'Zeit & Datum'], ['/schreiben', '爱好'], ['/me', 'Am Lernen'],
  ['/onboarding', "Los geht's"], ['/tour', /Weiter/], ['/feedback', /Mitgeschickt werden/], ['/verlauf', /Die Wörter der letzten/], ['/lizenzen', 'Lizenztexte'],
  ['/review', 'Aufdecken'], ['/write?w=猫', 'Vorführen'], ['/lesson/h1-wang-jia', 'Nachsprechen'], ['/speak/h1-wang-jia', 'Satz überspringen'],
];
for (const [path, word] of PAGES) {
  test(`Seite ${path} endet über der Leiste`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByText(word).filter({ visible: true }).first()).toBeVisible();
    expect(await behindBar(page)).toEqual([]);
  });
}

/** Alle Farben im Streifen hinter der Leiste. Das Bildschirmfoto liest der Browser selbst aus. */
async function coloursBelow(page: Page) {
  const png = (await page.screenshot({ clip: { x: 0, y: 760 - BAR, width: 360, height: BAR } })).toString('base64');
  const reader = await page.context().newPage();
  const found = await reader.evaluate(async (data) => {
    const img = new Image();
    img.src = `data:image/png;base64,${data}`;
    await img.decode();
    const g = new OffscreenCanvas(img.width, img.height).getContext('2d')!;
    g.drawImage(img, 0, 0);
    const p = g.getImageData(0, 0, img.width, img.height).data, set = new Set<string>();
    for (let i = 0; i < p.length; i += 4) set.add(`rgb(${p[i]}, ${p[i + 1]}, ${p[i + 2]})`);
    return [...set];
  }, png);
  await reader.close();
  return found;
}

for (const [path, word] of [['/lesson/h1-wang-jia', 'Nachsprechen'], ['/review', 'Aufdecken']]) {
  test(`Die feste Leiste auf ${path} wirft unten keinen Schatten`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('button', { name: word }).filter({ visible: true }).first()).toBeVisible();
    await page.waitForTimeout(600); // Einblenden
    expect(patched).toBeGreaterThan(0);
    expect(await coloursBelow(page)).toHaveLength(1);
  });
}

test('Der erste Knopf klebt nicht an der Leiste', async ({ page }) => {
  await page.goto('/onboarding');
  const go = page.getByRole('button', { name: /Los geht/ });
  await go.scrollIntoViewIfNeeded();
  await behindBar(page); // ans Ende rollen
  const { y, height } = (await go.boundingBox())!;
  expect(760 - BAR - (y + height)).toBeGreaterThanOrEqual(12);
});

test('Fenster enden über der Leiste', async ({ page }) => {
  const button = (name: RegExp) => page.getByRole('button', { name }).filter({ visible: true });
  const settled = async (what: string) => {
    await page.waitForTimeout(400); // bis das Blatt oben ist
    expect.soft(await behindBar(page), what).toEqual([]);
  };

  await page.goto('/');
  await button(/^Thema: /).click();
  await expect(page.getByText('Essen & Trinken').filter({ visible: true }).first()).toBeVisible();
  await settled('Thema wählen');

  await page.goto('/lesson/h1-wang-jia');
  await button(/^猫/).first().click();
  await expect(page.getByTestId('word-sheet')).toBeVisible();
  await settled('Wort');
});

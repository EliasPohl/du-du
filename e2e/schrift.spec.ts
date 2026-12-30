// Kein Text ist abgeschnitten, ragt über den Rand oder bricht mitten im Wort um (Issue #151): auf einem schmalen Handy mit normaler Schrift
// und auf einem üblichen mit doppelt so großer Systemschrift, der größten, die Android anbietet. Zeilenhöhen prüft src/lib/__tests__/layout.test.ts.
import { expect, test, type Page } from '@playwright/test';
import { doubleFont, misfits } from './schrift';

test.use({ contextOptions: { reducedMotion: 'reduce' } });
test.setTimeout(90_000);

const card = (hanzi: string, fromText: string) => ({
  hanzi, fromText,
  card: { due: '2026-01-01T00:00:00Z', stability: 5, difficulty: 5, elapsed_days: 1, scheduled_days: 3, learning_steps: 0, reps: 3, lapses: 0, state: 2, last_review: '2025-12-28T00:00:00Z' },
});

/** Adresse oder Tippen, danach das, was zu sehen sein muss, bevor gesucht wird. */
type Step = [go: string | ((page: Page) => Promise<void>), shown: string | RegExp];
const tap = (name: RegExp, role: 'button' | 'radio' = 'button') => (page: Page) => page.getByRole(role, { name }).first().click();

const PATHS: { name: string; level?: number; steps: Step[] }[] = [
  { name: 'Lesen, Wörter, Schreiben, Ich', level: 1, steps: [
    ['/', /^Lektion starten$/], [tap(/^Thema/), /^Geschichte wählen$/], [tap(/^Familie/, 'radio'), '王明的家'],
    ['/words', /^Themen$/], [tap(/^Alle Wörter/), '爸爸'], ['/schreiben', /^Übungsrunde$/], ['/me', /^Wortschatz$/],
  ] },
  { name: 'Geschichte, Nachsprechen, Wiederholen, Schreibfeld', level: 1, steps: [
    ['/lesson/h1-wang-jia', '王明的家'], [(page) => page.getByTestId('inline-word').nth(2).click(), /^Anhören$/],
    ['/speak/h1-wang-jia', /^Anhören$/], ['/review', /^Aufdecken$/], [tap(/^Aufdecken$/), /^Gewusst$/],
    ['/write?w=朋友', 'péng you'],
  ] },
  { name: 'Seiten unter „Ich“', level: 3, steps: [
    ['/', /^Lektion starten$/], [tap(/^Thema/), /^Geschichte wählen$/], ['/feedback', /GitHub/], ['/verlauf', '紧张'], ['/lizenzen', /Figtree/],
  ] },
  { name: 'Einführung', level: 1, steps: [['/tour', 'māo'], ...['Hören', 'Nachsprechen', 'Schreiben', 'Dranbleiben'].map((title): Step => [async (page) => {
    await tap(/^Weiter$/)(page);
    await expect(page.getByRole('heading', { name: new RegExp(`^${title}`) })).toBeInViewport({ ratio: 1 });
  }, new RegExp(`^${title}`)])] },
  { name: 'Einstieg', steps: [['/onboarding', '你好']] },
];

for (const [title, width, height, scale] of [['Schmales Handy', 360, 780, 1], ['Doppelt so große Schrift', 412, 846, 2]] as const) {
  test.describe(title, () => {
    test.use({ viewport: { width, height } });
    for (const { name, level, steps } of PATHS) {
      test(name, async ({ page }) => {
        const font = scale > 1 ? await doubleFont(page) : null;
        if (level) await page.addInitScript((s) => localStorage.setItem('dudu.state.v1', s), JSON.stringify({
          settings: { level, tourSeen: true }, progress: { readTexts: ['h1-wang-jia'], streak: 12 },
          cards: { 紧张: card('紧张', 'h3-xue-you-yong'), 你好: card('你好', 'h1-wang-jia') }, starred: ['你好'],
        }));
        const found: string[] = [];
        for (const [go, shown] of steps) {
          await (typeof go === 'string' ? page.goto(go) : go(page));
          await expect(page.getByText(shown).filter({ visible: true }).first()).toBeVisible();
          await page.waitForTimeout(400);
          found.push(...(await misfits(page, scale)).map((f) => `${shown}: ${f}`));
        }
        expect(found).toEqual([]);
        if (font) expect(font.patched, 'react-native-web meldet die große Schrift').toBeGreaterThan(0);
      });
    }
  });
}

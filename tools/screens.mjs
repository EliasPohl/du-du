#!/usr/bin/env node
// Bildschirmfotos aller Seiten für Vorher/Nachher (wissen/gestaltung.md).
//   npm run build:web && node tools/screens.mjs <ordner> [port]
// Startet einen Server auf dist-web, legt einen Lernstand an und fotografiert hell, dunkel, 360 dp und mit größter Zeichengröße.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium, devices } from 'playwright';

const out = process.argv[2] ?? 'e2e/screens/now';
const port = Number(process.argv[3] ?? 8098);
const dist = process.argv[4] ?? 'dist-web';
mkdirSync(out, { recursive: true });
const server = spawn('node', ['tools/serve-web.mjs', dist, String(port)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const base = `http://localhost:${port}`;

const state = {
  settings: { level: 1, pinyin: 'all', fontScale: 1, slowRate: 0.7, showTranslation: false, dailyGoalMin: 10 },
  progress: { readTexts: [], streak: 0, lastDay: null, minutesByDay: {}, spokenSentences: 0, bestScores: {}, written: {} },
  cards: {}, starred: [],
};
const pages = [['home', '/'], ['lesson', '/lesson/h1-wang-jia'], ['speak', '/speak/h1-wang-jia'], ['words', '/words'], ['review', '/review'], ['me', '/me'], ['write', '/write?w=%E5%AD%A6']];
const small = { ...devices['Pixel 7'], viewport: { width: 360, height: 780 } };
const laptop = { viewport: { width: 1366, height: 650 } }; // kleiner Laptop minus Browserleiste
// [Name, Gerät, Farbschema, Schriftgröße der Zeichen]
const variants = [['hell', devices['Pixel 7'], 'light', 1], ['dunkel', devices['Pixel 7'], 'dark', 1], ['360dp', small, 'light', 1], ['gross', small, 'light', 1.4], ['laptop', laptop, 'light', 1]];

const browser = await chromium.launch(process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : {});
try {
  for (const [vname, dev, scheme, fontScale] of variants) {
    const ctx = await browser.newContext({ ...dev, locale: 'de-DE', colorScheme: scheme });
    const p = await ctx.newPage();
    await p.goto(base);
    await p.evaluate((s) => localStorage.setItem('dudu.state.v1', JSON.stringify(s)), { ...state, settings: { ...state.settings, fontScale } });
    const first = await ctx.newPage();
    await first.goto(base); await first.waitForTimeout(400);
    await first.screenshot({ path: `${out}/${vname}-00-onboarding-skip.png` }).catch(() => {});
    await first.close();
    for (const [name, path] of pages) {
      await p.goto(base + path);
      await p.waitForTimeout(1600);
      await p.screenshot({ path: `${out}/${vname}-${name}.png` });
    }
    await p.evaluate(() => localStorage.clear());
    await p.goto(base); await p.waitForTimeout(1600);
    await p.screenshot({ path: `${out}/${vname}-onboarding.png` });
    await ctx.close();
  }
} finally {
  await browser.close();
  server.kill();
}
console.log(`Bilder in ${out}`);

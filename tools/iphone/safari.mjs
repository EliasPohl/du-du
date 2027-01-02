// Öffnet die Web-Version in echtem Safari: auf diesem Mac und in je einem iPhone-Simulator für jedes iOS, das er kennt. Prüft, was nur dort anders sein
// kann: Vorlesen, ein Wort antippen, den Lernstand behalten. Läuft nur auf einem Mac (GitHub Actions, iphone-probe.yml).
// Aufruf: node tools/iphone/safari.mjs <ordner> [adresse]
import { execFileSync, spawn } from 'node:child_process';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [out = 'ergebnis/safari', site = 'https://eliaspohl.github.io/du-du/'] = process.argv.slice(2);
mkdirSync(join(out, 'bilder'), { recursive: true });
const say = (line) => { console.log(line); appendFileSync(join(out, 'ergebnis.txt'), `${line}\n`); };
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

const PORT = 4455;
async function driver(method, path, body, ms = 120_000) {
  const r = await fetch(`http://127.0.0.1:${PORT}${path}`, { method, body: body && JSON.stringify(body), signal: AbortSignal.timeout(ms) });
  const { value } = await r.json();
  if (!r.ok) throw new Error(`${value?.error}: ${value?.message}`);
  return value;
}

/** Merkt sich im Browser jede Wiedergabe. */
const LISTEN = `window.__play = []; const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { const e = { el: this, from: this.currentTime, ready: this.readyState }; window.__play.push(e);
    const r = play.call(this); r.then(() => { e.said = 'ok'; }, (x) => { e.said = x.name; }); return r; };`;
const STATE = `return { laut: [...document.querySelectorAll('[data-testid="spoken-word"]')].length, spieler: (window.__play || []).slice(-1).map((e) => [e.said, 'vorher ' + e.from.toFixed(2),
  'jetzt ' + e.el.currentTime.toFixed(2), e.el.paused ? 'steht' : 'läuft', 'bereit ' + e.el.readyState])[0] || null };`;
/** Reihenfolgen von Springen und Abspielen. Jede startet mit einem eigenen Klick, sonst verbietet Safari den Ton. */
const WAYS = {
  'ohne Springen': 'a.play();',
  'springen, dann abspielen': 'a.currentTime = 5; a.play();',
  'abspielen, dann springen': 'a.play(); a.currentTime = 5;',
  'abspielen, springen sobald geladen': "a.addEventListener('loadedmetadata', () => { a.currentTime = 5; }, { once: true }); a.play();",
};

async function check(name, wanted) {
  say(`\n== ${name}`);
  let id;
  try {
    const session = await driver('POST', '/session', { capabilities: { alwaysMatch: wanted } }, 400_000);
    id = session.sessionId;
    say(`${session.capabilities.browserName} ${session.capabilities.browserVersion}, ${session.capabilities.platformName}`);
  } catch (e) { say(`kein Start: ${e.message.slice(0, 400)}`); return; }
  const at = `/session/${id}`, run = (script, ...args) => driver('POST', `${at}/execute/sync`, { script, args });
  const go = async (path) => { await driver('POST', `${at}/url`, { url: site + path }); };
  const find = async (css, ms = 30_000) => {
    for (const end = Date.now() + ms; ; await sleep(500)) {
      const [el] = await driver('POST', `${at}/elements`, { using: 'css selector', value: css });
      if (el) return Object.values(el)[0];
      if (Date.now() > end) throw new Error(`nicht gefunden: ${css}`);
    }
  };
  const click = async (css) => driver('POST', `${at}/element/${await find(css)}/click`, {});
  const picture = async (what) => writeFileSync(join(out, 'bilder', `${name.replace(/\W+/g, '-')}-${what}.png`), Buffer.from(await driver('GET', `${at}/screenshot`), 'base64'));
  const step = async (what, work) => { try { say(`${what}: ${JSON.stringify(await work())}`); } catch (e) { say(`${what}: FEHLER ${e.message.slice(0, 300)}`); } };

  await step('Seite', async () => { await go(''); await find('[role="button"], button'); return run('return navigator.userAgent'); });
  await step('kann Ogg Opus', () => run(`return new Audio().canPlayType('audio/ogg; codecs="opus"')`));
  await run(`localStorage.setItem('dudu.state.v1', JSON.stringify({ settings: { level: 1, tourSeen: true }, cards: {}, starred: [] }))`);
  await step('Geschichte', async () => { await go('lesson/h1-wang-jia'); await find('[aria-label="Vorlesen"]'); await run(LISTEN); return 'offen'; });
  await picture('geschichte').catch(() => {});
  await step('Vorlesen', async () => {
    await click('[aria-label="Vorlesen"]');
    const seen = [];
    for (let i = 0; i < 8; i++) { await sleep(1000); const s = await run(STATE); seen.push(`${s.laut} ${s.spieler?.join(' ')}`); }
    return seen;
  });
  await picture('vorlesen').catch(() => {});
  const src = await run('return (window.__play || []).map((e) => e.el.currentSrc)[0] || null').catch(() => null);
  await step('Pause', async () => { await click('[aria-label="Pause"]'); await sleep(500); return run(STATE); });
  await step('Wort antippen', async () => { await click('[aria-label^="爸爸"]'); await sleep(700); const first = await run(STATE); await sleep(1500); return [first, await run(STATE)]; });
  await picture('wort').catch(() => {});
  await step('Lernstand nach Neuladen', async () => { await go('me'); await find('[role="button"], button'); return run(`return Object.keys(localStorage).join(' ')`); });
  await step('Speicher dauerhaft', () => driver('POST', `${at}/execute/async`, { script: `const done = arguments[0]; if (!navigator.storage || !navigator.storage.persist) done('gibt es nicht');
    else navigator.storage.persisted().then((before) => navigator.storage.persist().then((now) => done('vorher ' + before + ', nach dem Fragen ' + now)))`, args: [] }));
  if (src) {
    for (const [way, code] of Object.entries(WAYS)) {
      await step(way, async () => {
        await run(`document.getElementById('probe')?.remove(); const b = document.createElement('button'); b.id = 'probe'; b.textContent = 'los'; b.style.cssText = 'position:fixed;z-index:9999;left:40px;top:120px;width:160px;height:90px';
          b.onclick = () => { window.__a?.pause(); const a = window.__a = new Audio(arguments[0]); ${code} }; document.body.append(b);`.replace('arguments[0]', JSON.stringify(src)));
        await click('#probe');
        await sleep(2500);
        return run('const a = window.__a; const r = [a.currentTime.toFixed(2), a.paused ? "steht" : "läuft", "bereit " + a.readyState]; a.pause(); return r;');
      });
    }
  }
  await driver('DELETE', at, undefined, 20_000).catch(() => {});
}

const simctl = (...args) => execFileSync('xcrun', ['simctl', ...args], { encoding: 'utf8' });
const { runtimes } = JSON.parse(simctl('list', 'runtimes', '-j')), { devices } = JSON.parse(simctl('list', 'devices', 'available', '-j'));
const phones = runtimes.filter((r) => r.isAvailable && r.platform === 'iOS').map((r) => ({ version: r.version, phone: devices[r.identifier]?.find((d) => /^iPhone/.test(d.name)) })).filter((x) => x.phone);
say(`Simulatoren: ${phones.map((p) => `iOS ${p.version} (${p.phone.name})`).join(', ')}`);
const server = spawn('safaridriver', ['-p', String(PORT)], { stdio: 'inherit' });
await sleep(3000);
await check('Safari auf dem Mac', { browserName: 'safari' });
for (const { version, phone } of phones) {
  try { simctl('boot', phone.udid); } catch { /* läuft schon */ }
  execFileSync('xcrun', ['simctl', 'bootstatus', phone.udid, '-b'], { stdio: 'ignore', timeout: 600_000 });
  await check(`iOS ${version}`, { browserName: 'safari', platformName: 'iOS', 'safari:useSimulator': true, 'safari:deviceUDID': phone.udid });
  try { simctl('shutdown', phone.udid); } catch { /* egal */ }
}
server.kill();

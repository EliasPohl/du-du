// Öffnet die Web-Version im echten Safari dieses Macs und misst, was nur dort anders sein kann: Vorlesen, ein Wort antippen, den Lernstand behalten.
// Läuft nur auf einem Mac (GitHub Actions, iphone-probe.yml). Fürs iPhone gibt es safari.sh: Dort kommen die Klicks von safaridriver nicht in der App an.
// Aufruf: node tools/iphone/safari.mjs <ordner> [adresse]
import { Buffer } from 'node:buffer';
import { execFileSync, spawn } from 'node:child_process';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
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
  // Zwei Bilder: was Safari selbst abgibt, und was wirklich auf dem Bildschirm steht.
  const picture = async (what) => {
    const file = join(out, 'bilder', `${name.replace(/\W+/g, '-')}-${what}`);
    execFileSync('screencapture', ['-x', `${file}-bildschirm.png`]);
    writeFileSync(`${file}.png`, Buffer.from(await driver('GET', `${at}/screenshot`), 'base64'));
  };
  const step = async (what, work) => { try { say(`${what}: ${JSON.stringify(await work())}`); } catch (e) { say(`${what}: FEHLER ${e.message.slice(0, 300)}`); } };

  await step('Seite', async () => { await go(''); await find('[role="button"], button'); return run('return navigator.userAgent'); });
  await step('kann Ogg Opus', () => run(`return new Audio().canPlayType('audio/ogg; codecs="opus"')`));
  await run(`localStorage.setItem('dudu.state.v1', JSON.stringify({ settings: { level: 1, tourSeen: true }, cards: {}, starred: [] }))`);
  await step('Geschichte', async () => { await go('lesson/h1-wang-jia'); await find('[aria-label="Vorlesen"]'); await run(LISTEN); return 'offen'; });
  await step('Bild 1', () => picture('geschichte'));
  await step('Vorlesen', async () => {
    await click('[aria-label="Vorlesen"]');
    const seen = [];
    for (let i = 0; i < 8; i++) { await sleep(1000); const s = await run(STATE); seen.push(`${s.laut} ${s.spieler?.join(' ')}`); }
    return seen;
  });
  await step('Bild 2', () => picture('vorlesen'));
  await step('Pause', async () => { await click('[aria-label="Pause"]'); await sleep(500); return run(STATE); });
  await step('Wort antippen', async () => { await click('[aria-label^="爸爸"]'); await sleep(700); const first = await run(STATE); await sleep(1500); return [first, await run(STATE)]; });
  await step('Bild 3', () => picture('wort'));
  await step('Lernstand nach Neuladen', async () => { await go('me'); await find('[role="button"], button'); return run(`return Object.keys(localStorage).join(' ')`); });
  await step('Speicher dauerhaft', () => driver('POST', `${at}/execute/async`, { script: `const done = arguments[0]; if (!navigator.storage || !navigator.storage.persist) done('gibt es nicht');
    else navigator.storage.persisted().then((before) => navigator.storage.persist().then((now) => done('vorher ' + before + ', nach dem Fragen ' + now)))`, args: [] }));
  // Eine fremde, ganz schlichte Seite: Ist auch sie weiß, zeichnet Safari auf diesem Mac nichts, und die App kann nichts dafür.
  await step('Gegenprobe', async () => { await driver('POST', `${at}/url`, { url: 'https://example.com/' }); await sleep(2000); await picture('gegenprobe'); return run('return document.title'); });
  // Safari bietet die Übersetzung trotz translate="no" an. Bleibt das Chinesische stehen, wenn jemand sie annimmt? Erst eine kleine Seite mit beidem, dann die App.
  const osa = (script) => execFileSync('osascript', ['-e', script], { encoding: 'utf8', timeout: 40_000 }).trim();
  const inSafari = (what) => osa(`tell application "System Events" to tell process "Safari"\n${what}\nend tell`);
  const MENU = 'menu 1 of menu item "Translation" of menu 1 of menu bar item "View" of menu bar 1';
  const mini = createServer((_, r) => r.setHeader('content-type', 'text/html; charset=utf-8').end(`<!doctype html><html lang="zh"><title>Probe</title><body style="font-size:32px">
    <p translate="no">我家有四个人，爸爸是医生。</p><p class="notranslate">我妈妈是老师，她很忙。</p><p>今天天气很好，我们去公园玩。</p><p>我很喜欢看书，也喜欢听音乐。</p></body></html>`)).listen(4456);
  const translate = async (what, ms = 15_000) => {
    osa('tell application "Safari" to activate'); await sleep(1500);
    say(`${what}, Menü: ${inSafari(`return name of every menu item of ${MENU}`)}`);
    inSafari(`click (first menu item of ${MENU} whose name starts with "Translate to")`); await sleep(3000);
    await picture(`${what}-gefragt`);
    try { say(`${what}, Fenster: ${inSafari('return name of every button of sheet 1 of window 1')}`); inSafari('click (first button of sheet 1 of window 1 whose name contains "Enable")'); } catch (e) { say(`${what}, kein Fenster: ${e.message.slice(-160)}`); }
    await sleep(ms); await picture(what);
    return (await run('return document.body.innerText')).slice(0, 400);
  };
  await step('Übersetzen, kleine Seite', async () => { await driver('POST', `${at}/url`, { url: 'http://localhost:4456/' }); await sleep(3000); return translate('uebersetzen-klein'); });
  await step('Übersetzen, App', async () => { await go('lesson/h1-wang-jia'); await find('[aria-label="Vorlesen"]'); await sleep(3000); return translate('uebersetzen-app'); });
  mini.close();
  await driver('DELETE', at, undefined, 20_000).catch(() => {});
}

const server = spawn('safaridriver', ['-p', String(PORT)], { stdio: 'inherit' });
await sleep(3000);
await check('Safari auf dem Mac', { browserName: 'safari' });
server.kill();

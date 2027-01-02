// Geht den Klickweg, den Maestro auf dem iPhone geht (tools/iphone/klickweg), hier im Browser. So fällt ein geänderter Text sofort auf und
// nicht erst auf dem Mac von GitHub, wo jede Minute zählt. Was es nur auf dem iPhone gibt, steht dort unter „platform: iOS“.
// Hier fehlt die Statusleiste des iPhones, alles liegt etwas höher: Beim Schreiben trifft der zweite Strich darum nicht, das ist kein Fehler.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { loadAll } from 'js-yaml';

const DIR = 'tools/iphone/klickweg';
const SAFARI = '${SEITE}'; // die Web-Version (11-safari.yaml)

interface Target { text?: string; id?: string; index?: number; optional?: boolean }
interface Swipe { start?: string; end?: string; from?: Target & { point?: string }; direction?: 'RIGHT' | 'DOWN' }
/** Die Befehle, die der Klickweg benutzt. Kommt einer dazu, den der Browser nicht kennt, bricht der Test ab. */
interface Commands {
  launchApp: { clearState?: boolean } | null;
  stopApp: null;
  openLink: string;
  tapOn: string | Target;
  inputText: string;
  assertVisible: string | Target;
  extendedWaitUntil: { visible: string | Target; timeout?: number; optional?: boolean };
  scrollUntilVisible: { element: string | Target; direction?: 'UP' | 'DOWN' };
  swipe: Swipe;
  setOrientation: string;
  waitForAnimationToEnd: { timeout?: number } | null;
  takeScreenshot: string;
  repeat: { times: number; commands: Step[] };
  runFlow: string | { when: { platform?: string; true?: string; notVisible?: string }; commands: Step[] };
}
type Step = keyof Commands | Partial<Commands>;

const steps = (file: string) => loadAll(readFileSync(`${DIR}/${file}`, 'utf8'))[1] as Step[];
const target = (t: string | Target): Target => (typeof t === 'string' ? { text: t } : t);

// Was man antippen oder vorlesen lassen kann, ist auf dem iPhone ein einziges Element. Seine Beschriftung ersetzt alles, was darin steht.
// Eine Fläche nur mit Namen (ein Satz, eine Gruppe von Knöpfen) gehört nicht dazu, ihre Teile stehen für sich.
const ONE = 'button, a, input, textarea, [tabindex="0"], [role=button], [role=link], [role=radio], [role=switch], [role=checkbox], [role=tab], [role=img]';

/** Läuft im Browser und findet, was auch Maestro findet. Strenger ist es nur hier: Was verdeckt ist, gilt als nicht da. */
function locate([{ text, id, index = 0 }, ONE_ELEMENT]: [Target, string]) {
  const whole = new RegExp(`^(?:${text})$`, 's');
  const seen = (el: Element) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && el.getAttribute('aria-hidden') !== 'true';
  // „{n} Wörter“ sind im Browser drei Stücke Text, auf dem iPhone ist es einer. Nur zwischen Elementen steht ein Leerzeichen.
  const words = (el: Element): string => el.getAttribute('aria-label') ?? [...el.childNodes]
    .map((n) => (n instanceof Element ? (seen(n) ? ` ${words(n)} ` : '') : n.textContent ?? '')).join('').replace(/ {2,}/g, ' ').trim();
  const hits: { x: number; y: number }[] = [];
  const check = (el: Element) => {
    const b = el.getBoundingClientRect();
    const [l, r, t, u] = [Math.max(b.left, 0), Math.min(b.right, innerWidth), Math.max(b.top, 0), Math.min(b.bottom, innerHeight)];
    if (r - l < 2 || u - t < 2) return;
    const at = { x: (l + r) / 2, y: (t + u) / 2 };
    const top = document.elementFromPoint(at.x, at.y);
    if (top && (el.contains(top) || top.contains(el))) hits.push(at);
  };
  const walk = (el: Element) => {
    if (!seen(el)) return;
    if (id) { if (el.getAttribute('data-testid') === id) check(el); for (const k of el.children) walk(k); return; }
    const one = el.matches(ONE_ELEMENT) || [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
    if (!one) { for (const k of el.children) walk(k); return; }
    if (whole.test(words(el).replace(/\u00ad/g, '').trim())) check(el);
  };
  walk(document.body);
  return hits[index] ?? null;
}

async function find(page: Page, t: Target, wait: number) {
  const end = Date.now() + wait;
  for (;;) {
    const at = await page.evaluate(locate, [t, ONE] as [Target, string]).catch(() => null); // beim Seitenwechsel gibt es kurz keine Seite
    if (at || Date.now() > end) return at;
    await page.waitForTimeout(100);
  }
}

async function run(page: Page, list: Step[], tablet: boolean): Promise<void> {
  const size = () => page.viewportSize()!;
  const spot = (percent: string, box = { x: 0, y: 0, ...size() }) => {
    const [x, y] = percent.split(',').map((p) => parseFloat(p) / 100);
    return { x: box.x + x * box.width, y: box.y + y * box.height };
  };
  const must = async (t: string | Target, optional = target(t).optional, wait = 8000) => {
    const at = await find(page, target(t), optional ? 700 : wait);
    if (!at && !optional) throw new Error(`Nicht zu sehen: ${JSON.stringify(t)}`);
    return at;
  };
  const drag = async (a: { x: number; y: number }, b: { x: number; y: number }) => {
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move(b.x, b.y, { steps: 12 });
    await page.mouse.up();
  };
  const commands: { [K in keyof Commands]: (value: Commands[K]) => Promise<unknown> } = {
    launchApp: async (o) => {
      if (o?.clearState) { await page.goto('/'); await page.evaluate(() => localStorage.clear()); }
      await page.goto('/');
    },
    stopApp: () => page.goto('about:blank'),
    openLink: async (url) => {
      if (url !== SAFARI) return page.goto(url.replace(/^dudu:\/\//, '/'));
      // Safari auf dem iPhone kennt die App noch nicht und fängt vorn an.
      await page.goto('/');
      await page.evaluate(() => localStorage.clear());
      return page.goto('/');
    },
    tapOn: async (t) => {
      let at = await must(t);
      // Wie Maestro erst tippen, wenn nichts mehr gleitet. Ein Fenster, das gerade hochfährt, wäre beim Klick sonst schon weiter.
      for (let i = 0; at && i < 40; i++) {
        await page.waitForTimeout(60);
        const now = await find(page, target(t), 0);
        if (now?.x === at.x && now.y === at.y) break;
        at = now ?? at;
      }
      if (at) await page.mouse.click(at.x, at.y);
      await page.waitForTimeout(150);
    },
    inputText: (t) => page.keyboard.type(t),
    assertVisible: (t) => must(t),
    extendedWaitUntil: (o) => must(o.visible, o.optional, 15_000),
    scrollUntilVisible: async (o) => {
      await page.mouse.move(size().width / 2, size().height / 2);
      for (let i = 0; i < 60 && !(await find(page, target(o.element), 0)); i++) {
        await page.mouse.wheel(0, o.direction === 'UP' ? -200 : 200);
        await page.waitForTimeout(80);
      }
      await must(o.element);
    },
    swipe: async (s) => {
      if (!s.from) return drag(spot(s.start!), spot(s.end!));
      const box = (await page.getByTestId(s.from.id!).filter({ visible: true }).boundingBox())!;
      const a = spot(s.from.point!, box);
      await drag(a, s.direction === 'RIGHT' ? { x: size().width * 0.9, y: a.y } : { x: a.x, y: size().height * 0.9 });
    },
    setOrientation: async (o) => {
      const [a, b] = [size().width, size().height].sort((m, n) => m - n);
      await page.setViewportSize(o === 'PORTRAIT' ? { width: a, height: b } : { width: b, height: a });
    },
    waitForAnimationToEnd: () => page.waitForTimeout(400),
    takeScreenshot: async (name) => { if (process.env.BILDER) await page.screenshot({ path: `${process.env.BILDER}/${tablet ? 'ipad' : 'iphone'}/${name}.png` }); },
    repeat: async (o) => { for (let i = 0; i < o.times; i++) await run(page, o.commands, tablet); },
    runFlow: async (o) => {
      if (typeof o === 'string') return run(page, steps(o), tablet);
      if (o.when.platform) { expect(o.when.platform).toBe('iOS'); return; }
      if (o.when.notVisible) { if (!(await find(page, target(o.when.notVisible), 700))) await run(page, o.commands, tablet); return; }
      const want = /^\$\{TABLET (==|!=) 'ja'\}$/.exec(o.when.true ?? '')![1] === '==';
      if (want === tablet) await run(page, o.commands, tablet);
    },
  };
  for (const step of list) {
    const [name, value] = typeof step === 'string' ? [step, null] : (Object.entries(step)[0] as [keyof Commands, never]);
    if (!(name in commands)) throw new Error(`Den Befehl „${name}“ kennt der Browser nicht, bitte hier ergänzen.`);
    await test.step(`${name} ${JSON.stringify(value) ?? ''}`.slice(0, 90), () => (commands[name] as (v: unknown) => Promise<unknown>)(value));
  }
}

// Beim Ändern reicht ein Teil: `KLICKWEG=7,8` geht nur den Einstieg (1) und diese beiden.
const only = process.env.KLICKWEG?.split(',').concat('1');
const flows = readdirSync(DIR).filter((f) => /^\d+-/.test(f)).sort((a, b) => parseInt(a, 10) - parseInt(b, 10))
  .filter((f) => !only || only.includes(`${parseInt(f, 10)}`));

for (const [device, width, height, tablet] of [['iPhone', 402, 874, false], ['iPad', 820, 1180, true]] as const) {
  test(`Der Klickweg für das iPhone passt noch zur App: ${device}`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width, height });
    for (const flow of flows) await test.step(flow, () => run(page, steps(flow), tablet));
  });
}

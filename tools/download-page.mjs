// Download-Seite für den QR-Code auf der gedruckten Karte: https://eliaspohl.github.io/du-du/app/
// Die Adresse ist gedruckt und darf sich nie ändern. Der Knopf zeigt auf die neueste APK aus den GitHub-Releases:
// beim Bau fest eingetragen (Rückfall), beim Öffnen im Browser noch einmal aktuell nachgeschlagen.
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const REPO = 'EliasPohl/du-du';
export const RELEASES_API = `https://api.github.com/repos/${REPO}/releases?per_page=30`;
export const RELEASES_PAGE = `https://github.com/${REPO}/releases`;

/**
 * Neueste APK aus der Release-Liste, oder null. Läuft auch im Browser (wird als Text in die Seite geschrieben),
 * darum ohne Zugriff auf andere Funktionen dieser Datei.
 */
export function newestApk(releases) {
  if (!Array.isArray(releases)) return null;
  const found = releases
    .filter((r) => !r.draft && String(r.tag_name).startsWith('apk-'))
    .map((r) => ({ date: r.published_at, apk: (r.assets || []).find((a) => a.name.endsWith('.apk') && a.state === 'uploaded') }))
    .filter((r) => r.apk)
    .sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  return found ? { url: found.apk.browser_download_url, mb: Math.round(found.apk.size / 1e6) } : null;
}

export function downloadPage(basePath, apk) {
  const href = apk?.url ?? RELEASES_PAGE;
  const size = apk ? `Für Android, ${apk.mb} MB` : 'Für Android';
  return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>Dúdu herunterladen</title>
<meta name="description" content="Chinesisch lesen, hören und nachsprechen.">
<link rel="icon" href="${basePath}/icon-192.png">
<style>
@font-face { font-family: Figtree; font-weight: 400; font-display: swap; src: url(figtree-400.ttf); }
@font-face { font-family: Figtree; font-weight: 700; font-display: swap; src: url(figtree-700.ttf); }
:root { --paper: #fffdfa; --card: #f6f0e8; --ink: #2a1d18; --soft: #6b5a51; --line: #ebe2d7; --red: #b81f2d; --press: #8f1520; }
@media (prefers-color-scheme: dark) { :root { --paper: #17120f; --card: #241d19; --ink: #f6ece3; --soft: #c4b3a9; --line: #342b26; } }
* { box-sizing: border-box; margin: 0; }
body { background: var(--paper); color: var(--ink); font: 400 1.125rem/1.5 Figtree, system-ui, sans-serif; }
main { max-width: 30rem; margin: 0 auto; padding: 40px 20px 48px; }
header { text-align: center; }
header img { width: 112px; height: 112px; border-radius: 26px; }
h1 { font-size: 2rem; line-height: 1.2; margin-top: 16px; }
header p { color: var(--soft); margin-top: 6px; }
.button { display: block; margin-top: 28px; padding: 18px 20px; border-radius: 18px; background: var(--red); color: #fff; font-weight: 700; font-size: 1.25rem; line-height: 1.3; text-align: center; text-decoration: none; }
[hidden] { display: none; }
.button.second { background: var(--card); color: var(--ink); margin-top: 12px; }
.button:active { background: var(--press); }
.button:focus-visible, a:focus-visible, summary:focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; }
.size { text-align: center; color: var(--soft); font-size: 1rem; margin-top: 10px; }
h2 { font-size: 1.25rem; margin: 36px 0 12px; }
ol { padding-left: 1.5em; }
li { padding-left: 4px; margin-bottom: 12px; }
li::marker { font-weight: 700; }
details { margin-top: 24px; background: var(--card); border-radius: 24px; padding: 4px 20px; }
summary { min-height: 48px; padding: 12px 0; font-weight: 700; cursor: pointer; }
details p { padding-bottom: 16px; }
.other { margin-top: 28px; text-align: center; color: var(--soft); }
.other a { color: inherit; display: inline-block; padding: 12px 0; }
</style>
</head>
<body>
<main>
<header>
<img src="${basePath}/icon-512.png" alt="" width="112" height="112">
<h1>Dúdu</h1>
<p>Chinesisch lesen, hören und nachsprechen</p>
</header>
<a class="button" id="web" href="${basePath}/" hidden>Am Computer öffnen</a>
<a class="button" id="apk" href="${href}">App herunterladen</a>
<p class="size" id="size">${size}</p>
<h2>So geht’s</h2>
<ol>
<li>Tippe oben auf „App herunterladen“ und warte, bis der Download fertig ist.</li>
<li>Öffne die heruntergeladene Datei.</li>
<li>Fragt das Handy, ob es Apps aus dieser Quelle installieren darf, erlaube es und tippe auf „Installieren“.</li>
</ol>
<details>
<summary>Das Samsung-Handy blockiert die Installation?</summary>
<p>Öffne die Einstellungen, dann „Sicherheit und Datenschutz“, und schalte „Automatische Sperre“ aus. Nach der Installation kannst du sie wieder einschalten.</p>
</details>
<p class="other"><a href="${basePath}/">Kein Android? Dúdu im Browser öffnen</a></p>
</main>
<script>
// Am Rechner hilft die APK nicht: dann steht die Web-Version vorn.
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !/Android/.test(navigator.userAgent)) {
  document.getElementById('web').hidden = false;
  document.getElementById('apk').classList.add('second');
}
${newestApk.toString()}
fetch('${RELEASES_API}')
  .then((r) => (r.ok ? r.json() : null))
  .then((list) => {
    const apk = newestApk(list);
    if (!apk) return;
    document.getElementById('apk').href = apk.url;
    document.getElementById('size').textContent = 'Für Android, ' + apk.mb + ' MB';
  })
  .catch(() => {});
</script>
</body>
</html>
`;
}

/** Schreibt <out>/app/index.html samt Schriften. Ohne Netz bleibt als Rückfall die Release-Übersicht. */
export async function buildDownloadPage(out, basePath) {
  let apk = null;
  try {
    const token = process.env.GITHUB_TOKEN;
    const res = await fetch(RELEASES_API, { headers: token ? { Authorization: `Bearer ${token}` } : {}, signal: AbortSignal.timeout(15000) });
    if (res.ok) apk = newestApk(await res.json());
  } catch {
    // unten gemeldet
  }
  if (!apk) console.warn('Download-Seite: neueste APK nicht gefunden, Rückfall ist die Release-Übersicht.');
  const dir = join(out, 'app');
  mkdirSync(dir, { recursive: true });
  for (const w of [400, 700]) copyFileSync(`assets/fonts/Figtree-${w}.ttf`, join(dir, `figtree-${w}.ttf`));
  writeFileSync(join(dir, 'index.html'), downloadPage(basePath, apk));
  console.log(`Download-Seite: ${apk?.url ?? RELEASES_PAGE}`);
}

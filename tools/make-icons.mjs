// Erzeugt App-Icon, adaptive Android-Icon-Ebenen, Splash und Favicon aus einer SVG-Vorlage.
// Aufruf: node tools/make-icons.mjs
// Schrift: Noto Serif SC Black (SIL Open Font License), nur das Zeichen 读 als Teilmenge.
import { Resvg } from '@resvg/resvg-js';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const font = join(root, 'tools/fonts/NotoSerifSC-Black-du.ttf');
const out = join(root, 'assets/images');

const RED = '#b81f2d';
const RED_DARK = '#8f1520';
const PAPER = '#fffaf4';

// Siegel: weißer Rahmen mit 读, zentriert in einem 1024er Feld.
// scale = Anteil der Kantenlänge, den das Siegel einnimmt.
function seal(scale, color) {
  const s = 1024 * scale;
  const o = (1024 - s) / 2;
  const stroke = s * 0.055;
  const r = s * 0.16;
  return `
    <rect x="${o + stroke / 2}" y="${o + stroke / 2}" width="${s - stroke}" height="${s - stroke}"
          rx="${r}" fill="none" stroke="${color}" stroke-width="${stroke}"/>
    <text x="512" y="${512 + s * 0.255}" text-anchor="middle" font-family="Noto Serif SC"
          font-weight="900" font-size="${s * 0.74}" fill="${color}">读</text>`;
}

const svg = (body, bg) => `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  ${bg ?? ''}${body}</svg>`;

const redBg = `<defs><radialGradient id="g" cx="35%" cy="25%" r="90%">
  <stop offset="0" stop-color="${RED}"/><stop offset="1" stop-color="${RED_DARK}"/></radialGradient></defs>
  <rect width="1024" height="1024" fill="url(#g)"/>`;

function render(file, content, size = 1024) {
  const png = new Resvg(content, {
    fitTo: { mode: 'width', value: size },
    font: { fontFiles: [font], loadSystemFonts: false, defaultFontFamily: 'Noto Serif SC' },
  }).render().asPng();
  writeFileSync(join(out, file), png);
  console.log('geschrieben:', file, size + 'px');
}

for (const f of ['expo-badge-white.png', 'expo-badge.png', 'expo-logo.png', 'logo-glow.png',
  'react-logo.png', 'react-logo@2x.png', 'react-logo@3x.png', 'tutorial-web.png']) {
  rmSync(join(out, f), { force: true });
}
mkdirSync(out, { recursive: true });

// Komplettes Icon (iOS, Web, Fallback): Siegel auf rotem Grund.
render('icon.png', svg(seal(0.62, PAPER), redBg));
// Android adaptive: Vordergrund innerhalb der sicheren Zone (66 %), Hintergrund rot.
render('android-icon-foreground.png', svg(seal(0.5, PAPER)));
render('android-icon-background.png', svg('', redBg));
render('android-icon-monochrome.png', svg(seal(0.5, '#ffffff')));
// Splash: Siegel, Hintergrundfarbe kommt aus app.json.
render('splash-icon.png', svg(seal(0.9, PAPER)), 512);
// Benachrichtigung (Android): weißes Siegel auf transparentem Grund, 96 px (expo-notifications).
render('notification-icon.png', svg(seal(0.8, '#ffffff')), 96);
render('favicon.png', svg(seal(0.62, PAPER), redBg), 96);

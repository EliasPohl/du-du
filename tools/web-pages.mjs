// Baut die Web-Vorschau für GitHub Pages (https://eliaspohl.github.io/du-du/) als PWA.
// Aufruf: node tools/web-pages.mjs [ausgabe=dist-pages] [basis=/du-du]
// 1. Export mit experiments.baseUrl (app.json wird nur für den Bau geändert und danach zurückgesetzt)
// 2. Manifest, Apple-Touch-Icon und Meta-Tags für „Zum Home-Bildschirm“ (iPhone)
// 3. Download-Seite unter /app/ für den QR-Code (tools/download-page.mjs)
// 4. 404.html als Rückfall, damit Unterseiten nach dem Neuladen gehen; .nojekyll für den Ordner _expo
import { Resvg } from '@resvg/resvg-js';
import { execFileSync } from 'node:child_process';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDownloadPage } from './download-page.mjs';

const out = process.argv[2] ?? 'dist-pages';
const base = (process.argv[3] ?? '/du-du').replace(/\/$/, '');
const RED = '#b81f2d';

/**
 * Kommt der Programmcode nicht an, bliebe die Seite weiß: wenn das Netz kurz weg ist, oder wenn der Browser nach einer neuen Fassung noch
 * die alte Seite aus seinem Speicher zeigt (bis zu zehn Minuten lang) und die Dateien dazu schon ersetzt sind. Darum einmal neu laden,
 * höchstens einmal in der Minute.
 */
const RETRY = `<script>addEventListener('error',function(e){try{var n=Date.now();if(e.target.tagName==='SCRIPT'&&n-(sessionStorage.nochmal||0)>6e4){sessionStorage.nochmal=n;setTimeout(function(){location.reload()},1500)}}catch(x){}},true)</script>`;

/** Fügt die PWA-Tags in den <head> ein (rein, getestet in tools/__tests__/web-pages.test.mjs). */
export function injectHead(html, basePath) {
  const tags = [
    RETRY,
    `<link rel="manifest" href="${basePath}/manifest.webmanifest">`,
    `<link rel="apple-touch-icon" href="${basePath}/apple-touch-icon.png">`,
    '<meta name="apple-mobile-web-app-capable" content="yes">',
    '<meta name="mobile-web-app-capable" content="yes">',
    '<meta name="apple-mobile-web-app-status-bar-style" content="default">',
    '<meta name="apple-mobile-web-app-title" content="Dúdu">',
    '<meta name="google" content="notranslate">',
    `<meta name="theme-color" content="${RED}">`,
  ].join('');
  if (!html.includes('</head>')) throw new Error('index.html ohne </head>');
  let res = html.replace('</head>', `${tags}</head>`);
  // Auf dem iPhone den Bereich unter der Notch mit nutzen (Safe-Area kommt aus der App).
  res = res.replace(/<meta name="viewport" content="([^"]*)"/, (m, v) => (v.includes('viewport-fit') ? m : `<meta name="viewport" content="${v}, viewport-fit=cover"`));
  // Übersetzt der Browser die Seite, steht auch das Chinesische auf Deutsch da.
  res = res.replace(/<html lang="[^"]*"/, '<html lang="de" translate="no"');
  return res;
}

export function manifest(basePath) {
  return {
    name: 'Dúdu – Chinesisch lesen',
    short_name: 'Dúdu',
    description: 'Chinesisch lesen, hören und nachsprechen.',
    lang: 'de',
    start_url: `${basePath}/`,
    scope: `${basePath}/`,
    display: 'standalone',
    background_color: '#fffdfa',
    theme_color: RED,
    icons: [192, 512].map((s) => ({ src: `${basePath}/icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })),
  };
}

function iconPng(size) {
  const data = readFileSync('assets/images/icon.png').toString('base64');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1024" height="1024"><image width="1024" height="1024" xlink:href="data:image/png;base64,${data}"/></svg>`;
  return new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
}

async function build() {
  const appJson = readFileSync('app.json', 'utf8');
  const cfg = JSON.parse(appJson);
  cfg.expo.experiments = { ...cfg.expo.experiments, baseUrl: base };
  writeFileSync('app.json', `${JSON.stringify(cfg, null, 2)}\n`);
  try {
    execFileSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', out], { stdio: 'inherit' });
  } finally {
    writeFileSync('app.json', appJson);
  }
  const index = join(out, 'index.html');
  writeFileSync(index, injectHead(readFileSync(index, 'utf8'), base));
  copyFileSync(index, join(out, '404.html'));
  writeFileSync(join(out, '.nojekyll'), '');
  writeFileSync(join(out, 'manifest.webmanifest'), JSON.stringify(manifest(base), null, 2));
  writeFileSync(join(out, 'apple-touch-icon.png'), iconPng(180));
  for (const s of [192, 512]) writeFileSync(join(out, `icon-${s}.png`), iconPng(s));
  await buildDownloadPage(out, base);
  console.log(`Web-Vorschau fertig in ${out}/ (Basis ${base}/)`);
}

if (import.meta.url === `file://${process.argv[1]}`) await build();

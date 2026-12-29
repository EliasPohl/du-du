// Sammelt die Lizenzen aller Programmpakete, die wirklich im gebauten Programm stecken, für „Quellen und Lizenzen“.
// Aufruf nach einer Änderung an den Paketen (die Karten nennen jede eingebaute Datei):
//   npx expo export --platform android --source-maps --output-dir /tmp/exp
//   node tools/build-lizenzen.mjs /tmp/exp
// Gleiche Lizenztexte stehen nur einmal da, darunter die Pakete mit ihren Copyright-Zeilen.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dirs = process.argv.slice(2);
if (!dirs.length) throw new Error('Aufruf: node tools/build-lizenzen.mjs <Export-Ordner mit .map-Dateien> …');
const maps = dirs.flatMap((d) => readdirSync(d, { recursive: true }).filter((f) => f.endsWith('.map')).map((f) => join(d, f)));
if (!maps.length) throw new Error('Keine .map-Datei gefunden. Mit --source-maps exportieren.');

const names = new Map(); // Name -> Ordner
for (const m of maps) {
  for (const s of JSON.parse(readFileSync(m, 'utf8')).sources) {
    const hit = /^(.*node_modules\/((?:@[^/]+\/)?[^/]+))\//.exec(s ?? '');
    if (!hit) continue;
    const dir = join(process.cwd(), hit[1].slice(hit[1].indexOf('node_modules')));
    if (existsSync(join(dir, 'package.json'))) names.set(hit[2], dir);
  }
}

const isCopyright = (l) => /^\s*(copyright\b|\(c\)|©)/i.test(l) && !/copyright (notice|owner|holder|license)/i.test(l);
const groups = new Map(); // gleicher Text ohne Copyright-Zeilen -> { license, text, packages }
const missing = [];
for (const [name, dir] of [...names].sort(([a], [b]) => (a < b ? -1 : 1))) {
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  const file = readdirSync(dir).find((f) => /^(licen[sc]e|copying)(\.|-|$)/i.test(f));
  const license = typeof pkg.license === 'string' ? pkg.license : pkg.license?.type ?? '';
  if (!license) missing.push(name);
  const raw = file ? readFileSync(join(dir, file), 'utf8').replace(/\r/g, '') : '';
  const author = typeof pkg.author === 'string' ? pkg.author : pkg.author?.name;
  const notice = raw.split('\n').filter(isCopyright).map((l) => l.trim());
  const body = raw.split('\n').filter((l) => !isCopyright(l)).join('\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  const key = `${license}|${body.replace(/^#*\s*(the )?mit license( \(mit\))?/i, '').replace(/[\s"'“”*#]+/g, ' ').trim().toLowerCase()}`;
  const g = groups.get(key) ?? { license, text: body, packages: [] };
  g.packages.push({ name, notice: notice.join(' ') || (author ? author.replace(/\s*[<(].*$/, '') : name.startsWith('@react-native/') ? 'Copyright (c) Meta Platforms, Inc. and affiliates.' : '') });
  groups.set(key, g);
}
if (missing.length) throw new Error(`Ohne Lizenzangabe: ${missing.join(', ')}`);

// Pakete ohne eigene Lizenzdatei gehören zum vollen Text derselben Lizenz, falls es einen gibt.
const list = [...groups.values()];
for (const g of list.filter((x) => !x.text)) {
  const full = list.filter((x) => x.text && x.license === g.license).sort((a, b) => b.packages.length - a.packages.length)[0];
  if (!full) throw new Error(`Kein Lizenztext für ${g.packages.map((p) => p.name).join(', ')} (${g.license})`);
  full.packages.push(...g.packages);
  list.splice(list.indexOf(g), 1);
}
list.sort((a, b) => b.packages.length - a.packages.length);
for (const g of list) g.packages.sort((a, b) => (a.name < b.name ? -1 : 1));
const text = (file) => JSON.stringify(readFileSync(file, 'utf8'));
writeFileSync('src/lib/package-licenses.ts', `// Gebaut von tools/build-lizenzen.mjs, nicht von Hand ändern.
export type PackageLicense = { license: string; text: string; packages: { name: string; notice: string }[] };
export const PACKAGE_LICENSES: PackageLicense[] = ${JSON.stringify(list, null, 1)};
export const ARPHIC_LICENSE = ${text('assets/strokes/ARPHICPL.TXT')};
export const FONT_LICENSE = ${text('assets/fonts/OFL.txt')};
/** Der übliche Wortlaut, hier aus einem Paket, das ihn mitbringt. */
export const APACHE_LICENSE = ${text('node_modules/typescript/LICENSE.txt')};
`);
console.log(`${names.size} Pakete, ${list.length} Lizenztexte: ${list.map((g) => `${g.license} ${g.packages.length}`).join(', ')}`);

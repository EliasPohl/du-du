#!/usr/bin/env node
// Release-Commit aus der Positivliste bauen.
//   node tools/release.mjs 0.2.0            -> Branch release/0.2.0 anlegen, prüfen, pushen
//   node tools/release.mjs 0.2.0 --dry-run  -> nur zeigen, welche Dateien hineinkämen
// Die Version vergibt Elias. Danach PR release/<Version> -> main, den Elias zusammenführt.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inRelease, releaseEntries } from './release-files.mjs';

const [version, ...flags] = process.argv.slice(2);
const dry = flags.includes('--dry-run');
const skipBuild = flags.includes('--no-build');
const git = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
const fail = (msg) => { console.error(`Abbruch: ${msg}`); process.exit(1); };

if (!/^0\.\d+\.\d+$/.test(version ?? '')) fail('Version im Format 0.MINOR.PATCH angeben, z. B. node tools/release.mjs 0.2.0');

const entries = releaseEntries();
const files = git(['ls-files']).split('\n').filter((f) => inRelease(f, entries));
for (const e of entries) if (!files.some((f) => inRelease(f, [e]))) fail(`Eintrag "${e}" der Positivliste passt zu keiner Datei.`);
console.log(`${files.length} Produktdateien für ${version}.`);
if (dry) { console.log(files.join('\n')); process.exit(0); }
if (git(['rev-parse', '--abbrev-ref', 'HEAD']) !== 'develop') fail('Release nur von develop aus.');
if (git(['status', '--porcelain'])) fail('Es gibt ungespeicherte Änderungen. Erst committen.');

const changelog = readFileSync('CHANGELOG.md', 'utf8');
if (!/## Unveröffentlicht\s+###/.test(changelog)) fail('CHANGELOG.md hat keine Einträge unter "Unveröffentlicht".');
const today = new Date().toISOString().slice(0, 10);
const released = changelog.replace('## Unveröffentlicht', `## Unveröffentlicht\n\n## [${version}] – ${today}`);

git(['fetch', 'origin', 'main']);
const dir = mkdtempSync(join(tmpdir(), 'dudu-release-'));
const branch = `release/${version}`;
try {
  git(['worktree', 'add', '-b', branch, dir, 'origin/main']);
  for (const f of git(['ls-files'], dir).split('\n').filter(Boolean)) rmSync(join(dir, f), { force: true });
  for (const f of files) cpSync(f, join(dir, f), { recursive: true });
  writeFileSync(join(dir, 'CHANGELOG.md'), released);
  for (const [file, set] of [['app.json', (j) => { j.expo.version = version; }], ['package.json', (j) => { j.version = version; delete j.scripts.prepare; }]]) {
    const j = JSON.parse(readFileSync(join(dir, file), 'utf8')); set(j);
    writeFileSync(join(dir, file), JSON.stringify(j, null, 2) + '\n');
  }
  if (!skipBuild) {
    console.log('Prüfe den Release-Stand: npm ci und Android-Bundle ...');
    execFileSync('npm', ['ci', '--ignore-scripts'], { cwd: dir, stdio: 'inherit' });
    execFileSync('npx', ['expo', 'export', '--platform', 'android', '--output-dir', join(tmpdir(), `dudu-${version}-bundle`)],
      { cwd: dir, stdio: 'inherit', env: { ...process.env, CI: '1' } });
  }
  git(['add', '-A'], dir);
  git(['commit', '-m', `Release ${version}`], dir);
  git(['push', '-u', 'origin', branch], dir);
  writeFileSync('CHANGELOG.md', released);
  console.log(`\nFertig: Branch ${branch} gepusht.\n1. PR öffnen: https://github.com/EliasPohl/du-du/compare/main...${branch}\n2. CHANGELOG.md auf develop committen (Abschnitt ${version} ist eingetragen).`);
} finally {
  if (existsSync(dir)) git(['worktree', 'remove', '--force', dir]);
}

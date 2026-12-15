#!/usr/bin/env node
// Prüft Wissensdateien: Kopf mit stand/sicherheit, höchstens 200 Zeilen, relative Links zeigen auf echte Dateien.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const md = (dir) => (existsSync(dir) ? readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.md')).map((f) => join(dir, f)) : []);
const wissen = md('wissen');
const all = [...wissen, ...md('docs'), 'AGENTS.md', 'CLAUDE.md', 'README.md', 'CHANGELOG.md'];
const errors = [];

for (const f of wissen) {
  const s = readFileSync(f, 'utf8');
  const head = /^---\n([\s\S]*?)\n---/.exec(s)?.[1] ?? '';
  if (!/^stand: \d{4}-\d{2}-\d{2}$/m.test(head)) errors.push(`${f}: Kopf ohne "stand: JJJJ-MM-TT"`);
  if (!/^sicherheit: (belegt|allgemein|vermutung|offen|gemischt)$/m.test(head)) errors.push(`${f}: Kopf ohne gültige "sicherheit:"`);
}
for (const f of all) {
  const s = readFileSync(f, 'utf8');
  if (f.startsWith('wissen') && s.split('\n').length > 200) errors.push(`${f}: über 200 Zeilen, bitte teilen`);
  const text = s.replace(/```[\s\S]*?```/g, '');
  for (const [, target] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^(https?:|mailto:|#)/.test(target)) continue;
    const path = join(dirname(f), target.split('#')[0]);
    if (!existsSync(path)) errors.push(`${f}: Link auf fehlende Datei ${target}`);
  }
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Wissen ok: ${all.length} Dateien geprüft.`);

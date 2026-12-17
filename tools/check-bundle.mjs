// Budget für den Programmcode: das Android-JS-Bundle (Hermes) darf höchstens 8 MB groß sein (Hermes-Bytecode; 17.12.2026 von 7 auf 8 MB, Stand 7,3 MB mit 180 Texten und Schreib-Übung, ADR 0005).
// Läuft nach `npm run build:android-bundle`. Siehe wissen/guidelines/app-guidelines-technik.md.
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const BUDGET = 8 * 1024 * 1024;
const files = [];
const walk = (d) => {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(hbc|js)$/.test(f) && p.includes('_expo')) files.push(p);
  }
};
walk(process.argv[2] ?? 'dist-android');
if (!files.length) {
  console.error('Kein Android-Bundle gefunden. Erst `npm run build:android-bundle` laufen lassen.');
  process.exit(1);
}
const size = files.reduce((n, f) => n + statSync(f).size, 0);
const mb = (b) => (b / 1024 / 1024).toFixed(2);
console.log(`JS-Bundle: ${mb(size)} MB (Budget ${mb(BUDGET)} MB)`);
if (size > BUDGET) process.exit(1);

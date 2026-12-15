import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { inRelease, releaseEntries } from '../release-files.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const entries = releaseEntries(join(root, 'tools/release-files.txt'));

function walk(dir) {
  return readdirSync(join(root, dir)).flatMap((n) => {
    const p = `${dir}/${n}`;
    return statSync(join(root, p)).isDirectory() ? walk(p) : [p];
  });
}
const isDev = (f) => /__tests__|\.test\.tsx?$/.test(f);
const srcFiles = walk('src').filter((f) => !isDev(f));

describe('Release-Positivliste', () => {
  it('enthält jede Produktdatei in src/', () => {
    expect(srcFiles.filter((f) => !inRelease(f, entries))).toEqual([]);
  });

  it('enthält keine Tests, Werkzeuge oder Wissen', () => {
    const dev = ['tools/', 'e2e/', 'wissen/', 'docs/', '.github/', '.claude/', 'src/lib/__tests__/x.test.ts', 'AGENTS.md'];
    expect(dev.filter((f) => inRelease(f, entries))).toEqual([]);
  });

  it('Produktcode lädt keine Entwicklungsdateien', () => {
    const bad = /from ['"][^'"]*(tools\/|e2e\/|__tests__|vitest|@playwright)|require\(['"][^'"]*(tools\/|e2e\/)/;
    const offenders = srcFiles.filter((f) => /\.tsx?$/.test(f) && bad.test(readFileSync(join(root, f), 'utf8')));
    expect(offenders).toEqual([]);
  });
});

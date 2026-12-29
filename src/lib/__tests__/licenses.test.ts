import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LICENSE_TEXTS, SOURCES } from '../licenses';
import { ARPHIC_LICENSE, FONT_LICENSE, PACKAGE_LICENSES } from '../package-licenses';

describe('Quellen und Lizenzen', () => {
  it('zeigt die Lizenzen von Strichfolge und Schriften unverändert', () => {
    expect(ARPHIC_LICENSE).toBe(readFileSync('assets/strokes/ARPHICPL.TXT', 'utf8'));
    expect(FONT_LICENSE).toBe(readFileSync('assets/fonts/OFL.txt', 'utf8'));
  });
  it('nennt zu jeder Quelle Lizenz und Adresse', () => {
    for (const s of SOURCES) {
      expect(s.license, s.title).toBeTruthy();
      expect(s.url, s.title).toMatch(/^https:\/\//);
    }
    for (const name of ['HanDeDict', 'CC-CEDICT', 'Make Me a Hanzi', 'Kokoro']) expect(SOURCES.some((s) => s.title.startsWith(name)), name).toBe(true);
  });
  it('bringt zu jeder Lizenz den vollen Text mit', () => {
    for (const l of LICENSE_TEXTS) expect(l.text.length, l.title).toBeGreaterThan(500);
    for (const g of PACKAGE_LICENSES) expect(g.text, g.packages[0].name).toBeTruthy();
  });
  // Neues Paket im Programm: tools/build-lizenzen.mjs neu laufen lassen.
  it('nennt jedes Paket, das src/ benutzt', () => {
    const named = new Set(PACKAGE_LICENSES.flatMap((g) => g.packages.map((p) => p.name)));
    const deps = Object.keys(JSON.parse(readFileSync('package.json', 'utf8')).dependencies).filter((d) => existsSync(`node_modules/${d}`));
    const used = deps.filter((d) => readFileSync('src/app/_layout.tsx', 'utf8').includes(`from '${d}`));
    expect(used.length).toBeGreaterThan(0);
    for (const d of used) expect(named.has(d), d).toBe(true);
  });
});

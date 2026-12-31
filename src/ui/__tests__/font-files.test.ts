import { existsSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({ useColorScheme: () => 'light' }));
vi.mock('@/lib/store', () => ({ useApp: () => 1 }));
const { font, zh } = await import('../theme');

const read = (file: string) => readFileSync(file, 'utf8');
type Plugin = string | [string, { android: { fonts: string[] } }];
const plugins: Plugin[] = JSON.parse(read('app.json')).expo.plugins;
const embedded = (plugins.find((p) => p[0] === 'expo-font') as Exclude<Plugin, string>)[1].android.fonts;
const icons = /createIconSet\(glyphs, '(\w+)', ''\)/.exec(read('src/ui/icon-set.android.ts'))?.[1];

// Android findet eine eingebaute Schrift nur unter dem Namen ihrer Datei. Stimmt einer nicht, steht dort stillschweigend eine andere.
it('baut auf Android genau die Schriften ein, die der Code benutzt', () => {
  expect(embedded.map((file) => basename(file, '.ttf')).sort()).toEqual([...new Set([...Object.values(font), ...Object.values(zh), icons])].sort());
  for (const file of embedded) expect(existsSync(file), file).toBe(true);
});

it('lädt auf iPhone und im Browser dieselben Dateien, in der Android-App keine', () => {
  const loaded = [...read('src/ui/font-files.ts').matchAll(/'([\w-]+)': require\('\.\.\/\.\.\/(assets\/fonts\/[\w-]+\.ttf)'\)/g)];
  expect(loaded.map(([, name, file]) => [name, `./${file}`])).toEqual(embedded.filter((file) => file.startsWith('./assets/')).map((file) => [basename(file, '.ttf'), file]));
  expect(read('src/ui/font-files.android.ts')).not.toContain('require(');
});

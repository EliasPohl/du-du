import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

// Expo baut jedes installierte Paket ganz in die App ein, auch wenn es niemand benutzt. Fünf davon machten sie größer. (Issue #163)
const json = (f) => JSON.parse(readFileSync(f, 'utf8'));

/** Pakete, die der eigene Code nicht nennt, und wofür sie trotzdem da sind. */
const WHY = {
  'expo-constants': 'verlangt expo-router',
  'expo-dev-client': 'Bau zum Entwickeln (eas.json, „development“)',
  'expo-glass-effect': 'gehört zu expo-router',
  'expo-linking': 'verlangt expo-router',
  'expo-system-ui': 'setzt „userInterfaceStyle“ aus app.json auf Android um',
  'react-dom': 'Web-Version',
  'react-native-gesture-handler': 'verlangt react-native-drawer-layout, ein Teil von expo-router',
  'react-native-screens': 'gehört zu expo-router',
  'react-native-tab-view': 'die Reiter (expo-router/js-top-tabs)',
  'react-native-web': 'Web-Version',
  'react-native-worklets': 'verlangt react-native-reanimated',
};

const filesIn = (dir) => readdirSync(dir, { recursive: true }).map((f) => join(dir, f)).filter((f) => /\.(tsx?|m?js|json|gradle|kt)$/.test(f) && statSync(f).isFile());

it('jedes Paket in package.json wird benutzt oder hat hier einen Grund', () => {
  const own = [...['src', 'modules', 'plugins', 'tools'].flatMap(filesIn).filter((f) => !/package-licenses|pakete\.test/.test(f)), 'app.json', 'metro.config.js']
    .map((f) => readFileSync(f, 'utf8')).join('\n');
  const used = (name) => new RegExp(`['"]${name}(/[^'"]*)?['"]`).test(own);
  const unused = Object.keys(json('package.json').dependencies).filter((name) => !used(name));
  expect(unused.sort()).toEqual(Object.keys(WHY).sort());
});

it('kein Baustein von Expo ist nur da, weil ihn ein anderes Paket nutzen könnte', () => {
  const optional = Object.entries(json('package-lock.json').packages).filter(([path, p]) => p.peer && p.optional && existsSync(join(path, 'expo-module.config.json')));
  expect(optional.map(([path]) => path)).toEqual([]);
});

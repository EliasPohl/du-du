// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'dist-web/*', 'dist-android/*', 'coverage/*', 'playwright-report/*', 'test-results/*'],
  },
  {
    // Vergessenes Warten: Eine Probe schrieb ihre Datei, ohne darauf zu warten. Ihr Fehler kam nie an, und kein Test merkte es.
    files: ['src/**/*.ts', 'src/**/*.tsx'],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: __dirname } },
    rules: { '@typescript-eslint/no-floating-promises': 'error' },
  },
  {
    // Wächst der Inhalt während `entering`, bleibt auf dem Handy die alte Höhe stehen und Karten überlappen (Issue #134).
    files: ['src/**/*.tsx'],
    rules: { 'no-restricted-syntax': ['error', { selector: "JSXAttribute[name.name='entering']", message: 'Einblenden nur mit <Appear> aus src/ui/kit.tsx (Issue #134).' }] },
  },
]);

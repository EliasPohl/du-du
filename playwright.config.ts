import { defineConfig, devices } from '@playwright/test';

// Ende-zu-Ende-Tests gegen die Web-Vorschau (npm run build:web).
// Lokal kann ein vorhandenes Chrome genutzt werden: PW_CHROME=/usr/bin/google-chrome
export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:8099',
    ...devices['Pixel 7'],
    locale: 'de-DE',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    launchOptions: process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : {},
  },
  webServer: { command: 'node tools/serve-web.mjs dist-web 8099', port: 8099, reuseExistingServer: !process.env.CI },
});

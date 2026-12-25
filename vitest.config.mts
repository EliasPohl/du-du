import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'tools/**/*.test.mjs'],
    coverage: {
      provider: 'v8',
      include: ['src/lib/**/*.ts'],
      exclude: ['src/lib/kv*.ts', 'src/lib/speech.ts', 'src/lib/mic-recorder*.ts', 'src/lib/store.ts', 'src/lib/types.ts', 'src/lib/audio-index.ts', 'src/lib/audio-timing.ts', 'src/lib/audio-slow.ts', 'src/lib/strokes.ts', 'src/lib/stroke-files.ts'],
      thresholds: { lines: 85, functions: 85, branches: 75 },
    },
  },
});

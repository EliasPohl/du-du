import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const PLATFORM = /\.(?:android|ios|native|web)(\.tsx?)$/;

// Metro geht Endung für Endung durch: Neben `x.ts` käme `x.android.tsx` nie an die Reihe. Eine Meldung dazu gibt es nicht (Issue #162).
it('gibt jeder Plattform-Datei ein Gegenstück mit derselben Endung', () => {
  const files = readdirSync('src', { recursive: true }).filter((f) => PLATFORM.test(f)).map((f) => join('src', f));
  expect(files.length).toBeGreaterThan(5);
  expect(files.filter((f) => !existsSync(f.replace(PLATFORM, '$1')))).toEqual([]);
});

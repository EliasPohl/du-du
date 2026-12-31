import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Der Baustein lässt die App auf einem ganz vollen Handy starten. Er nutzt eine Eigenheit von expo-updates, die der Kotlin-Übersetzer
// nicht prüft: Mit „useDeveloperSupport“ bleibt es aus und fasst seine Datenbank nicht an. (ADR 0011)
const read = (file) => readFileSync(`node_modules/expo-updates/android/src/main/java/expo/modules/updates/${file}`, 'utf8');
const controller = read('UpdatesController.kt');
const body = (name) => controller.slice(controller.indexOf(`fun ${name}(`)).split('\n  }\n')[0];

describe('Baustein für ein volles Handy', () => {
  it('schaltet die Updates aus, bevor expo-updates etwas auf dem Handy anfasst', () => {
    const start = body('initializeWithoutStarting');
    expect(start).toMatch(/if \(useDeveloperSupport && !UpdatesPackage\.isUsingNativeDebug\) \{\s+if \(BuildConfig\.USE_DEV_CLIENT\) \{/);
    expect(start).toMatch(/\} else \{\s+singletonInstance = DisabledUpdatesController\(context, null\)\s+\}\s+return\s+\}/);
    expect(start.indexOf('DisabledUpdatesController(context, null)')).toBeLessThan(start.indexOf('UpdatesLogger('));
  });
  it('kommt zuerst dran: Der spätere Start von expo-updates ändert nichts mehr', () => {
    expect(body('initialize')).toMatch(/if \(singletonInstance == null\) \{\s+initializeWithoutStarting\(context, useDeveloperSupport\)/);
  });
  // Mit expo-dev-client übernimmt dort ein anderer Teil. Er meldet „eingeschaltet“ und kennt keine einzige Datei: Ohne den Hinweis bekäme
  // jede mitgelieferte Datei eine leere Adresse, und Stimme und Strichfolge blieben weg.
  it('sagt der App danach, dass ihre Dateien in der APK stecken', () => {
    expect(read('UpdatesDevLauncherController.kt')).toContain('get() = _isUsingEmbeddedAssetsOverride ?: launcher?.isUsingEmbeddedAssets ?: false');
    expect(readFileSync('node_modules/expo-asset/build/PlatformUtils.js', 'utf8')).toContain('expoUpdatesIsInstalledAndEnabled && !expoUpdatesIsUsingEmbeddedAssets');
    expect(readFileSync('modules/full-storage/android/src/main/java/app/dudu/fullstorage/FullStoragePackage.kt', 'utf8'))
      .toMatch(/useDeveloperSupport = true\)\n(\s+\/\/.*\n)+\s+\(UpdatesController\.instance as\? UpdatesDevLauncherInterface\)\?\.setIsUsingEmbeddedAssets\(true\)/);
  });
  it('landet in der App', () => {
    const args = ['node_modules/expo-modules-autolinking/bin/expo-modules-autolinking.js', 'resolve', '--platform', 'android', '--json'];
    const { modules } = JSON.parse(execFileSync('node', args, { encoding: 'utf8' }));
    expect(modules.find((m) => m.packageName === 'full-storage').projects[0].packages).toEqual(['app.dudu.fullstorage.FullStoragePackage']);
  });
});

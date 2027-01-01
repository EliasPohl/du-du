import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

// Der Baustein klinkt sich an einer Stelle ein, die der Kotlin-Übersetzer nicht prüft: Expo sucht seinen Empfänger über den Namen der
// Aktion und nimmt den mit der höchsten Priorität. Ändert Expo daran etwas, käme die Erinnerung still wieder zu spät. (ADR 0010)
const EXPO = 'node_modules/expo-notifications/android/src/main/';
const require = createRequire(import.meta.url);
const receivers = (file) => [...readFileSync(file, 'utf8').matchAll(/<receiver[\s\S]*?<\/receiver>/g)].map(([xml]) => ({
  priority: Number(/<intent-filter[^>]*android:priority="(-?\d+)"/.exec(xml)?.[1] ?? 0),
  actions: [...xml.matchAll(/<action android:name="([^"]+)"/g)].map((m) => m[1]),
}));

describe('Baustein für pünktliche Erinnerungen', () => {
  const [ours] = receivers('modules/on-time-reminder/android/src/main/AndroidManifest.xml');
  const [expo] = receivers(`${EXPO}AndroidManifest.xml`);

  it('steht vor dem Empfänger von Expo und hört auf dieselben Aktionen, dazu auf eine neue Zeitzone', () => {
    expect(ours.priority).toBeGreaterThan(expo.priority);
    expect([...ours.actions].sort()).toEqual([...expo.actions, 'android.intent.action.TIMEZONE_CHANGED'].sort());
  });
  it('hört auf die Aktion, mit der Expo seinen Empfänger sucht', () => {
    const service = readFileSync(`${EXPO}java/expo/modules/notifications/service/NotificationsService.kt`, 'utf8');
    expect(ours.actions).toContain(/NOTIFICATION_EVENT_ACTION = "([^"]+)"/.exec(service)[1]);
    expect(service).toMatch(/queryBroadcastReceivers\(searchIntent, 0\)\.firstOrNull\(\)/);
  });
  it('zeigt die neue Erinnerung an der Stelle der alten: Expo nimmt die Kennung als Platz in der Leiste', () => {
    const present = readFileSync(`${EXPO}java/expo/modules/notifications/service/delegates/ExpoPresentationDelegate.kt`, 'utf8');
    expect(present).toContain('val tag = request.identifier');
    const ours = readFileSync('modules/on-time-reminder/android/src/main/java/app/dudu/ontimereminder/OnTimeScheduling.kt', 'utf8');
    expect(ours).toContain("NotificationRequest(identifier.substringBefore('@')");
  });
  it('nimmt den Empfänger von Expo aus der App, sonst erscheint die Erinnerung nach einem Update doppelt', async () => {
    const config = require('../../plugins/on-time-reminder')({ name: 'Test', slug: 'test' });
    const manifest = { manifest: { $: {}, application: [{ $: { 'android:name': '.MainApplication' } }] } };
    const { modResults } = await config.mods.android.manifest({ ...config, modRequest: {}, modResults: manifest });
    expect(modResults.manifest.application[0].receiver)
      .toEqual([{ $: { 'android:name': 'expo.modules.notifications.service.NotificationsService', 'tools:node': 'remove' } }]);
    expect(require('../../app.json').expo.plugins).toContain('./plugins/on-time-reminder');
  });
});

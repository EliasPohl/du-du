// Nimmt den Wecker-Empfänger von expo-notifications aus der App heraus, für ihn springt der aus modules/on-time-reminder ein. Blieben
// beide drin, kämen Wecker aus einer älteren Fassung der App noch beim alten an, und die Erinnerung erschiene doppelt. (ADR 0010)
const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

const EXPO = 'expo.modules.notifications.service.NotificationsService';

module.exports = function withOnTimeReminder(config) {
  return withAndroidManifest(config, (cfg) => {
    AndroidConfig.Manifest.ensureToolsAvailable(cfg.modResults);
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(cfg.modResults);
    const others = (app.receiver ?? []).filter((r) => r.$['android:name'] !== EXPO);
    app.receiver = [...others, { $: { 'android:name': EXPO, 'tools:node': 'remove' } }];
    return cfg;
  });
};

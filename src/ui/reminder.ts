// Tägliche Erinnerung auf dem Handy: lokale Benachrichtigungen, kein Push-Server, nichts geht nach außen.
// Geplant werden einzelne Termine für die nächsten Tage (src/lib/reminder.ts), neu bei jedem Start und nach dem Lernen.
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { useEffect } from 'react';
import { Linking, Platform } from 'react-native';
import { dayKey } from '@/lib/days';
import { reminderContent, reminderTimes } from '@/lib/reminder';
import { useApp } from '@/lib/store';

export const reminderSupported = true;
const CHANNEL = 'erinnerung';

// Ist die App gerade offen, braucht es keinen Hinweis oben.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false, shouldSetBadge: false }),
});

/** Kanal anlegen (Android zeigt die Frage nach der Erlaubnis erst danach) und um Erlaubnis bitten. */
export async function askReminderPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Tägliche Erinnerung', importance: AndroidImportance.DEFAULT,
    });
  }
  const now = await Notifications.getPermissionsAsync();
  if (now.granted) return true;
  if (!now.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

export const openNotificationSettings = () => { Linking.openSettings().catch(() => {}); };

async function sync(on: boolean, hour: number, learnedToday: boolean) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!on || !(await Notifications.getPermissionsAsync()).granted) return;
  for (const date of reminderTimes(new Date(), hour, learnedToday)) {
    await Notifications.scheduleNotificationAsync({
      content: reminderContent(date),
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
    });
  }
}

/** Plant die Erinnerungen neu, sobald sich Schalter, Uhrzeit oder der letzte Lerntag ändern (einmal im Wurzel-Layout). */
export function useReminderSync() {
  const on = useApp((s) => s.settings.reminder);
  const hour = useApp((s) => s.settings.reminderHour);
  const lastDay = useApp((s) => s.progress.lastDay);
  const learnedToday = lastDay === dayKey();
  useEffect(() => { sync(on, hour, learnedToday).catch(() => {}); }, [on, hour, learnedToday]);
}

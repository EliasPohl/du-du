// Tägliche Erinnerung auf dem Handy: lokale Benachrichtigungen, kein Push-Server, nichts geht nach außen.
// Geplant werden einzelne Termine für die nächsten Tage (src/lib/reminder.ts), neu bei jedem Start und nach dem Lernen.
import { requireOptionalNativeModule } from 'expo';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { useEffect, useState } from 'react';
import { Linking, Platform } from 'react-native';
import { dayKey } from '@/lib/days';
import { clockTime, DAILY, reminderConfirmText, reminderContent, reminderId, reminderTimes } from '@/lib/reminder';
import { useApp } from '@/lib/store';
import { useNow } from './use-now';

export const reminderSupported = true;
const CHANNEL = 'erinnerung';

// Ist die App gerade offen, braucht es keinen Hinweis oben. Ausnahme: die Bestätigung beim Einschalten.
Notifications.setNotificationHandler({
  handleNotification: async (n) => {
    const show = n.request.content.data?.confirm === true;
    return { shouldShowBanner: show, shouldShowList: show, shouldPlaySound: false, shouldSetBadge: false };
  },
});

/** Android-Kanal anlegen. Ohne Kanal verwirft Android die Nachricht still, darum vor jeder Planung. */
async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Tägliche Erinnerung', importance: AndroidImportance.DEFAULT,
  });
}

/** Kanal anlegen (Android zeigt die Frage nach der Erlaubnis erst danach) und um Erlaubnis bitten. */
export async function askReminderPermission(): Promise<boolean> {
  await ensureChannel();
  const now = await Notifications.getPermissionsAsync();
  if (now.granted) return true;
  if (!now.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/**
 * Sofortige Bestätigung beim Einschalten: zeigt, dass Benachrichtigungen ankommen, und nennt die Uhrzeit.
 * Kommt sie nicht, liegt es an den Handy-Einstellungen, nicht an der Uhrzeit.
 */
export async function confirmReminder(hour: number): Promise<void> {
  await ensureChannel();
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Erinnerung ist an', body: reminderConfirmText(hour), data: { confirm: true } },
    trigger: Platform.OS === 'android' ? { channelId: CHANNEL } : null,
  });
}

export const openNotificationSettings = () => { Linking.openSettings().catch(() => {}); };

/** Kommt die Erinnerung durch? Auf Android lässt sich auch der Kanal allein abschalten, dann gilt die App selbst weiter als erlaubt. */
async function getsThrough(): Promise<boolean> {
  if (!(await Notifications.getPermissionsAsync()).granted) return false;
  return Platform.OS !== 'android' || (await Notifications.getNotificationChannelAsync(CHANNEL))?.importance !== AndroidImportance.NONE;
}

/**
 * Soll die App erinnern, aber das Handy lässt nichts durch? Umstellen kann man das nur außerhalb der App, und ein neues Handy fängt ohne
 * Erlaubnis an. Darum fragt sie bei jedem Zurückkommen nach (`now` aus useNow).
 */
export function useReminderBlocked(wanted: boolean, now: Date): boolean {
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    let current = true;
    (wanted ? getsThrough() : Promise.resolve(true)).then((ok) => { if (current) setBlocked(!ok); }).catch(() => {});
    return () => { current = false; };
  }, [wanted, now]);
  return blocked;
}

/** Löst auf dem iPhone die Termine von der Zeitzone, in der sie geplant wurden. Auf Android gibt es diese Funktion nicht, dort geht es von selbst. */
const Clock = requireOptionalNativeModule<{ keepClockTime(): Promise<void> }>('OnTimeReminder');

/**
 * Der Termin soll seine Uhrzeit auch nach einem Flug behalten, dafür sorgt modules/on-time-reminder. Auf dem iPhone braucht der Baustein dafür
 * `CALENDAR`, also Tag und Stunde. `DATE` wäre dort nur eine Stoppuhr.
 */
const at = (date: Date): Notifications.SchedulableNotificationTriggerInput => Platform.OS === 'ios'
  ? { type: Notifications.SchedulableTriggerInputTypes.CALENDAR, year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate(), hour: date.getHours() }
  : { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL };

/**
 * Planungen laufen nacheinander. Sonst legt eine alte noch Termine an, nachdem die neue alles gelöscht hat: Wer die Erinnerung einschaltet und
 * gleich wieder aus, bekäme sie trotzdem.
 */
let running = Promise.resolve();
let newest = 0;
async function plan(turn: number, on: boolean, hour: number, learnedToday: boolean) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!on || !(await Notifications.getPermissionsAsync()).granted) return;
  await ensureChannel();
  for (const date of reminderTimes(new Date(), hour, learnedToday)) {
    if (turn !== newest) return; // Die nächste Planung wartet schon und räumt auf.
    await Notifications.scheduleNotificationAsync({
      identifier: reminderId(date),
      content: { ...reminderContent(date), data: { at: clockTime(date) } },
      trigger: at(date),
    });
  }
  await Clock?.keepClockTime();
}

/** Nimmt die tägliche Erinnerung aus der Leiste. Die Bestätigung beim Einschalten bleibt stehen. */
async function clearShown() {
  const shown = (await Notifications.getPresentedNotificationsAsync()).map((n) => n.request.identifier);
  await Promise.all(shown.filter((id) => id.startsWith(DAILY)).map((id) => Notifications.dismissNotificationAsync(id)));
}

/** Plant die Erinnerungen neu, sobald sich Schalter, Uhrzeit oder der letzte Lerntag ändern (einmal im Wurzel-Layout). */
export function useReminderSync() {
  const on = useApp((s) => s.settings.reminder);
  const hour = useApp((s) => s.settings.reminderHour);
  const lastDay = useApp((s) => s.progress.lastDay);
  // Mit Tag im Schlüssel: Bleibt die App über Nacht offen, wird am neuen Tag und nach dem Lernen neu geplant.
  const now = useNow();
  const today = dayKey(now);
  const learnedToday = lastDay === today;
  // Hat man sie wieder erlaubt, soll sie nicht erst am nächsten Tag kommen.
  const blocked = useReminderBlocked(on, now);
  useEffect(() => {
    const turn = ++newest;
    running = running.then(() => plan(turn, on, hour, learnedToday)).catch(() => {});
  }, [on, hour, learnedToday, today, blocked]);
  // Wer die App öffnet oder zu ihr zurückkommt, braucht den Hinweis in der Leiste nicht mehr.
  useEffect(() => { clearShown().catch(() => {}); }, [now]);
}

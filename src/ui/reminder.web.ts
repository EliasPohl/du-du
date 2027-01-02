// Im Browser gibt es keine geplanten Benachrichtigungen (expo-notifications nur Android und iOS): Einstellung ausblenden.
export const reminderSupported = false;
export const askReminderPermission = async (): Promise<boolean> => false;
export const confirmReminder = async (_hour: number): Promise<void> => {};
export const openNotificationSettings = () => {};
export const useReminderBlocked = (_wanted: boolean, _now: Date): boolean => false;
export function useReminderSync() {}

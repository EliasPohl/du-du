import { expect, it, vi } from 'vitest';

// Hooks ohne Bildschirm: Jeder Aufruf gilt als Zeichnen nach einer Änderung, alle Effekte laufen.
vi.mock('react', async (load) => ({
  ...await load<object>(), useEffect: (run: () => void) => { run(); }, useSyncExternalStore: (_: unknown, get: () => unknown) => get(),
}));
// Das Handy im Kleinen: Kennung und Uhrzeit der geplanten Mitteilungen
const planned = vi.hoisted(() => new Set<string>());
vi.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 3 }, SchedulableTriggerInputTypes: { DATE: 'date' }, setNotificationHandler: () => {},
  setNotificationChannelAsync: () => Promise.resolve(), getPermissionsAsync: () => Promise.resolve({ granted: true }), getPresentedNotificationsAsync: () => Promise.resolve([]),
  cancelAllScheduledNotificationsAsync: () => Promise.resolve(planned.clear()),
  scheduleNotificationAsync: (n: { identifier: string; content: { data: { at: string } } }) => Promise.resolve(planned.add(`${n.identifier} ${n.content.data.at}`)),
}));
vi.mock('expo', () => ({ requireOptionalNativeModule: () => null }));
vi.mock('react-native', () => ({ Platform: { OS: 'android' }, Linking: {} }));
vi.mock('../../lib/kv', () => ({ kv: { get: () => null, set: () => true } }));
vi.mock('../use-now', () => ({ useNow: () => new Date() }));
for (const name of ['days', 'reminder', 'store'] as const) vi.doMock(`@/lib/${name}`, () => import(`../../lib/${name}.ts`));

const { actions } = await import('../../lib/store');
const { useReminderSync } = await import('../reminder');
const draw = (component: () => void, reminder: boolean) => { actions.updateSettings({ reminder, reminderHour: 18 }); component(); };

it('Die Erinnerung steht für die nächsten sieben Tage da und verschwindet beim Ausschalten, auch gleich nach dem Einschalten', async () => {
  vi.useFakeTimers({ now: new Date(2027, 0, 4, 9) });
  draw(useReminderSync, true);
  await vi.advanceTimersByTimeAsync(10);
  expect(planned.size).toBe(7);
  expect([...planned][0]).toBe('erinnerung@2027-01-04 2027-01-04T18:00');
  draw(useReminderSync, false);
  await vi.advanceTimersByTimeAsync(10);
  expect(planned.size).toBe(0);
  draw(useReminderSync, true);
  draw(useReminderSync, false);
  await vi.advanceTimersByTimeAsync(10);
  expect(planned.size).toBe(0);
});

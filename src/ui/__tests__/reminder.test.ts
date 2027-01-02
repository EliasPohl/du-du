import { beforeEach, describe, expect, it, vi } from 'vitest';

// Hooks ohne Bildschirm: Ein Effekt läuft wie bei React nur, wenn sich eine seiner Abhängigkeiten geändert hat.
const hooks = vi.hoisted(() => ({ at: 0, deps: [] as unknown[][], state: [] as unknown[] }));
vi.mock('react', async (load) => ({
  ...await load<object>(),
  useSyncExternalStore: (_: unknown, get: () => unknown) => get(),
  useState: (first: unknown) => { const i = hooks.at++; hooks.state[i] ??= first; return [hooks.state[i], (next: unknown) => { hooks.state[i] = next; }]; },
  useEffect: (run: () => void, deps: unknown[]) => {
    const old = hooks.deps[hooks.at];
    hooks.deps[hooks.at++] = deps;
    if (!old || deps.some((d, i) => !Object.is(d, old[i]))) run();
  },
}));
// Das Handy im Kleinen: Kennung und Uhrzeit der geplanten Mitteilungen
const planned = vi.hoisted(() => new Set<string>());
/** Was man in den Einstellungen des Handys umstellen kann, und wann man zuletzt in die App kam. */
const phone = vi.hoisted(() => ({ granted: true, channel: 5, now: new Date(2027, 0, 4, 9) }));
vi.mock('expo-notifications', () => ({
  AndroidImportance: { NONE: 2, DEFAULT: 5 }, SchedulableTriggerInputTypes: { DATE: 'date' }, setNotificationHandler: () => {},
  setNotificationChannelAsync: () => Promise.resolve(), getPermissionsAsync: () => Promise.resolve({ granted: phone.granted }),
  getNotificationChannelAsync: () => Promise.resolve({ importance: phone.channel }), getPresentedNotificationsAsync: () => Promise.resolve([]),
  cancelAllScheduledNotificationsAsync: () => Promise.resolve(planned.clear()),
  scheduleNotificationAsync: (n: { identifier: string; content: { data: { at: string } } }) => Promise.resolve(planned.add(`${n.identifier} ${n.content.data.at}`)),
}));
vi.mock('expo', () => ({ requireOptionalNativeModule: () => null }));
vi.mock('react-native', () => ({ Platform: { OS: 'android' }, Linking: {} }));
vi.mock('../../lib/kv', () => ({ kv: { get: () => null, set: () => true } }));
vi.mock('../use-now', () => ({ useNow: () => phone.now }));
for (const name of ['days', 'reminder', 'store'] as const) vi.doMock(`@/lib/${name}`, () => import(`../../lib/${name}.ts`));

const { actions } = await import('../../lib/store');
const { useReminderBlocked: blocked, useReminderSync: sync } = await import('../reminder');

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2027, 0, 4, 9) });
  planned.clear(); hooks.deps = []; hooks.state = [];
  Object.assign(phone, { granted: true, channel: 5, now: new Date(2027, 0, 4, 9) });
});

describe('Die Erinnerung', () => {
  /** Zeichnet die App neu, sofort noch einmal nach jeder Antwort des Handys. */
  const draw = async (reminder: boolean) => {
    actions.updateSettings({ reminder, reminderHour: 18 });
    for (let i = 0; i < 2; i++) { hooks.at = 0; sync(); await vi.advanceTimersByTimeAsync(10); }
    return [...planned];
  };

  it('steht für die nächsten sieben Tage da und verschwindet beim Ausschalten', async () => {
    const all = await draw(true);
    expect(all).toHaveLength(7);
    expect(all[0]).toBe('erinnerung@2027-01-04 2027-01-04T18:00');
    expect(await draw(false)).toEqual([]);
  });
  it('kommt nicht, wenn man sie einschaltet und gleich wieder aus', async () => {
    actions.updateSettings({ reminder: true, reminderHour: 18 });
    hooks.at = 0; sync();
    expect(await draw(false)).toEqual([]);
  });
  it('ist gleich wieder da, wenn man sie im Handy gesperrt hatte und wieder erlaubt', async () => {
    phone.granted = false;
    expect(await draw(true)).toEqual([]);
    Object.assign(phone, { granted: true, now: new Date(2027, 0, 4, 9, 1) });
    expect(await draw(true)).toHaveLength(7);
  });
});

describe('Der Hinweis „Benachrichtigungen sind aus“', () => {
  /** Kommt zurück in die App und liest, was unter dem Schalter steht. */
  const open = async (wanted: boolean) => {
    phone.now = new Date(phone.now.getTime() + 1);
    hooks.at = 0; blocked(wanted, phone.now);
    await vi.advanceTimersByTimeAsync(5);
    hooks.at = 0;
    return blocked(wanted, phone.now);
  };

  it('erscheint, solange das Handy nichts durchlässt, und geht danach von selbst', async () => {
    expect(await open(true)).toBe(false);
    phone.granted = false;
    expect(await open(true)).toBe(true);
    phone.granted = true;
    expect(await open(true)).toBe(false);
  });
  it('erscheint auch, wenn nur die tägliche Erinnerung gesperrt ist', async () => {
    phone.channel = 2;
    expect(await open(true)).toBe(true);
  });
  it('bleibt weg, wenn niemand erinnert werden will', async () => {
    phone.granted = false;
    expect(await open(false)).toBe(false);
  });
});

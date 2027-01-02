import { beforeEach, describe, expect, it, vi } from 'vitest';

// Der Bildschirm ist vorn, bis man ihn verlässt. Über `app` meldet das Handy, ob die App zu sehen ist.
const screen = vi.hoisted(() => ({ leave: () => {}, app: (_: string) => {}, left: null as number | null }));
vi.mock('react', async (load) => ({ ...await load<object>(), useCallback: (run: unknown) => run }));
vi.mock('expo-router', () => ({ useFocusEffect: (enter: () => () => void) => { screen.leave = enter(); } }));
vi.mock('react-native', () => ({ AppState: { addEventListener: (_: string, tell: (s: string) => void) => { screen.app = tell; return { remove: () => {} }; } } }));
vi.mock('../../lib/kv', () => ({ kv: { get: () => null, set: () => true } }));
vi.mock('../presence', () => ({ thereUntil: () => screen.left ?? Date.now() }));
for (const name of ['store'] as const) vi.doMock(`@/lib/${name}`, () => import(`../../lib/${name}.ts`));

const { actions, getState } = await import('../../lib/store');
const { useStudyTime: study } = await import('../study-time');

const MINUTE = 60_000;
const minutes = (day: string) => Math.round((getState().progress.minutesByDay[day] ?? 0) * 10) / 10;
/** Der Rechner schläft: Die Uhr geht weiter, sonst geschieht nichts. */
const sleep = (ms: number) => vi.setSystemTime(Date.now() + ms);

describe('Die Lernzeit', () => {
  beforeEach(() => { vi.useFakeTimers({ now: new Date(2027, 0, 4, 18) }); actions.reset(); screen.left = null; });

  it('zählt jede Minute gleich und den Rest beim Verlassen', () => {
    study();
    vi.advanceTimersByTime(3.5 * MINUTE);
    expect(minutes('2027-01-04')).toBe(3);
    screen.leave();
    expect(minutes('2027-01-04')).toBe(3.5);
    vi.advanceTimersByTime(5 * MINUTE);
    expect(minutes('2027-01-04')).toBe(3.5);
  });
  it('steht still, solange die App nicht zu sehen ist', () => {
    study();
    vi.advanceTimersByTime(MINUTE / 2);
    screen.app('background');
    vi.advanceTimersByTime(20 * MINUTE);
    screen.app('active');
    vi.advanceTimersByTime(MINUTE / 2);
    screen.leave();
    expect(minutes('2027-01-04')).toBe(1);
  });
  it.each([['liest danach weiter', MINUTE], ['geht danach gleich zurück', 0]])('zählt nicht, wie lange der Laptop zugeklappt war (%s)', (_, after) => {
    study();
    vi.advanceTimersByTime(2 * MINUTE);
    sleep(3 * 60 * MINUTE);
    vi.advanceTimersByTime(after);
    screen.leave();
    expect(minutes('2027-01-04')).toBe(3);
  });
  it('zählt nicht weiter, wenn niemand mehr davor sitzt, und geht danach von selbst weiter', () => {
    study();
    vi.advanceTimersByTime(2.5 * MINUTE);
    screen.left = Date.now();
    vi.advanceTimersByTime(40 * MINUTE);
    expect(minutes('2027-01-04')).toBe(2.5);
    screen.left = null;
    vi.advanceTimersByTime(3.5 * MINUTE);
    expect(minutes('2027-01-04')).toBe(6.5); // Die angefangene Minute zählt ganz.
  });
  it('gehört zu dem Tag, an dem man lernt, auch um Mitternacht', () => {
    vi.setSystemTime(new Date(2027, 0, 4, 23, 56, 30));
    study();
    vi.advanceTimersByTime(7 * MINUTE);
    screen.leave();
    expect([minutes('2027-01-04'), minutes('2027-01-05')]).toEqual([3, 4]); // Die Minute um Mitternacht zählt zum neuen Tag.
    expect(getState().progress.streak).toBe(2);
  });
});

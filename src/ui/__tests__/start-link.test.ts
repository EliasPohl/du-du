import { beforeEach, describe, expect, it, vi } from 'vitest';

// Das Handy im Kleinen: der letzte Link, den `expo-linking` sah, und die Seite, die gerade offen ist.
const phone = vi.hoisted(() => ({ os: 'android', link: null as string | null, page: '/', leave: () => {} }));
vi.mock('react', async (load) => ({ ...await load<object>(), useEffect: (run: () => void) => { run(); } }));
vi.mock('react-native', () => ({
  Platform: { get OS() { return phone.os; } },
  AppState: { addEventListener: (_: string, f: (state: string) => void) => { phone.leave = () => f('background'); return { remove: () => {} }; } },
}));
vi.mock('expo-router', () => ({ usePathname: () => phone.page }));
vi.mock('expo-linking', () => ({ getLinkingURL: () => phone.link, clearInitialURL: () => { phone.link = null; } }));

const STORY = 'dudu://lesson/h1-wang-jia';
/** Startet das Programm der App. `opens` legt das Fenster an: Expo Router nennt dafür den Link, den Android sich vom ersten Mal merkt. */
const app = async () => {
  vi.resetModules();
  const { useStartLink: watch } = await import('../start-link');
  const { redirectSystemPath } = await import('../../app/+native-intent');
  return { watch, redirectSystemPath, opens: (first = 'dudu://') => redirectSystemPath({ path: first, initial: true }) };
};

describe('Womit die App anfängt', () => {
  beforeEach(() => { phone.os = 'android'; phone.link = null; phone.page = '/'; });

  it('beginnt auf der Startseite', async () => {
    expect((await app()).opens()).toBe('/');
  });
  it('bleibt auf der offenen Seite, wenn Android nur das Fenster neu anlegt', async () => {
    const { watch, opens } = await app();
    phone.page = '/lesson/h3-zoo';
    watch();
    expect(opens()).toBe('/lesson/h3-zoo');
  });
  it('folgt einem Link nur, bis man die App verlässt', async () => {
    phone.link = STORY;
    const { watch, opens } = await app();
    expect(opens()).toBe(STORY);
    phone.page = '/words';
    watch();
    phone.leave();
    expect(opens()).toBe('/words');
  });
  it('lässt jeden Link durch, der bei laufender App ankommt, und auf dem iPhone auch den ersten', async () => {
    const { redirectSystemPath, opens } = await app();
    expect(redirectSystemPath({ path: STORY, initial: false })).toBe(STORY);
    phone.os = 'ios';
    expect(opens(STORY)).toBe(STORY);
  });
});

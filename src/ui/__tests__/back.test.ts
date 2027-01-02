import { beforeEach, describe, expect, it, vi } from 'vitest';

// Das Handy im Kleinen: Stapel der Seiten und die Zurück-Taste. Wer sich zuletzt gemeldet hat, kommt wie bei Android zuerst dran.
const phone = vi.hoisted(() => ({ pages: [] as string[], keys: [] as (() => boolean)[], level: 1 as number | null }));
vi.mock('react', async (load) => ({ ...await load<object>(), useEffect: (run: () => void) => { run(); }, useEffectEvent: (f: unknown) => f }));
vi.mock('react-native', () => ({ BackHandler: { addEventListener: (_: string, f: () => boolean) => { phone.keys.unshift(f); return { remove: () => {} }; } } }));
vi.mock('expo-router', () => ({
  usePathname: () => phone.pages.at(-1),
  router: {
    canGoBack: () => phone.pages.length > 1,
    back: () => { if (phone.pages.length < 2) throw new Error('Darunter liegt keine Seite'); phone.pages.pop(); },
    replace: (to: string) => { phone.pages.splice(-1, 1, to); },
  },
}));
vi.mock('@/lib/store', () => ({ getState: () => ({ settings: { level: phone.level } }) }));
const { goBack, useBackKey: listen } = await import('../back');

/** Öffnet die App mit diesen Seiten und drückt die Zurück-Taste. */
const press = (...pages: string[]) => {
  phone.pages = pages;
  listen();
  phone.keys.unshift(() => { if (pages.length < 2) return false; pages.pop(); return true; }); // So macht es der Router, er meldet sich nach der App
  return phone.keys.some((key) => key()) ? phone.pages.at(-1) : 'App verlassen';
};

describe('Zurück', () => {
  beforeEach(() => { phone.keys = []; phone.level = 1; });

  it('führt von einer Seite, die ein Link geöffnet hat, zur Startseite, statt die App zu schließen', () => {
    expect(press('/lesson/h1-wang-jia')).toBe('/');
  });
  it('geht sonst genau eine Seite zurück', () => {
    expect(press('/', '/lesson/h1-wang-jia', '/speak/h1-wang-jia')).toBe('/lesson/h1-wang-jia');
  });
  it.each(['/', '/onboarding', '/tour'])('verlässt die App, wo sie anfängt: %s', (page) => {
    expect(press(page)).toBe('App verlassen');
  });
  it('führt ohne gewählte Stufe zum Einstieg', () => {
    phone.level = null;
    expect(press('/verlauf')).toBe('/onboarding');
  });
  it('geht auch als Knopf: nach dem Neuladen zur Startseite, sonst eine Seite zurück', () => {
    phone.pages = ['/write'];
    goBack();
    expect(phone.pages).toEqual(['/']);
    phone.pages = ['/schreiben', '/write'];
    goBack();
    expect(phone.pages).toEqual(['/schreiben']);
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';

const sqlite = vi.hoisted(() => ({ getItemSync: vi.fn(), setItemSync: vi.fn() }));
vi.mock('expo-sqlite/kv-store', () => ({ default: sqlite }));
const { kv: phone } = await import('../kv'), { kv: browser } = await import('../kv.web');

describe('Speicher', () => {
  const own = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  /** Der Speicher, den der Browser der Seite gibt. `get`: Schon der Zugriff darauf kann scheitern. */
  const give = (get: () => unknown) => Object.defineProperty(globalThis, 'localStorage', { configurable: true, get });
  afterEach(() => {
    if (own) Object.defineProperty(globalThis, 'localStorage', own); else Reflect.deleteProperty(globalThis, 'localStorage');
    vi.resetAllMocks();
    vi.unstubAllGlobals();
  });

  it('liest und schreibt auf dem Handy und im Browser', () => {
    const data = new Map<string, string>();
    give(() => ({ getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); } }));
    sqlite.getItemSync.mockReturnValueOnce(null).mockReturnValueOnce('neu');
    for (const kv of [browser, phone]) {
      expect(kv.get('a')).toBeNull();
      expect(kv.set('a', 'neu')).toBe(true);
      expect(kv.get('a')).toBe('neu');
    }
    expect(sqlite.setItemSync).toHaveBeenCalledWith('a', 'neu');
  });

  it('wirft nicht, wenn kein Platz mehr da ist, und sagt, dass es nicht geklappt hat', () => {
    const full = () => { throw new Error('voll'); };
    give(() => ({ getItem: () => 'alt', setItem: full }));
    sqlite.getItemSync.mockReturnValue('alt');
    sqlite.setItemSync.mockImplementation(full);
    for (const kv of [browser, phone]) {
      expect(kv.set('a', 'neu')).toBe(false);
      expect(kv.get('a')).toBe('alt');
    }
  });

  it('merkt im Browser, wenn ein anderes Fenster etwas geändert hat, notfalls erst beim Zurückkommen', () => {
    const data = new Map([['a', 'alt']]), page = new EventTarget();
    give(() => ({ getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); } }));
    vi.stubGlobal('window', page);
    vi.stubGlobal('document', page);
    const changed = vi.fn(() => { browser.get('a'); });
    browser.get('a');
    browser.watch!('a', changed);
    browser.set('a', 'selbst geschrieben');
    page.dispatchEvent(new Event('storage'));
    expect(changed).not.toHaveBeenCalled();
    for (const event of ['storage', 'visibilitychange', 'pageshow']) {
      data.set('a', `vor ${event}`);
      page.dispatchEvent(new Event(event));
      page.dispatchEvent(new Event('storage'));
    }
    expect(changed).toHaveBeenCalledTimes(3);
    expect(phone.watch).toBeUndefined();
  });

  it('unterscheidet „gibt es nicht“ von „lässt sich nicht lesen“', () => {
    const locked = () => { throw new Error('gesperrt'); };
    give(locked);
    sqlite.getItemSync.mockImplementation(locked);
    for (const kv of [browser, phone]) expect(kv.get('a')).toBeUndefined();
    expect(browser.set('a', 'neu')).toBe(false);
  });
});

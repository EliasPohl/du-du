import { expect, it, vi } from 'vitest';

const MINUTE = 60_000;
/** Ein Browserfenster, in dem gerade die Seite aufgegangen ist. */
async function open() {
  vi.resetModules();
  vi.useFakeTimers({ now: new Date(2027, 0, 4, 18) });
  const view = new EventTarget();
  vi.stubGlobal('window', view);
  return { view, opened: Date.now(), ...await import('../presence.web') };
}

it('zählt am Laptop bis fünf Minuten nach der letzten Berührung', async () => {
  const { opened, thereUntil } = await open();
  vi.advanceTimersByTime(4 * MINUTE);
  expect(thereUntil()).toBe(opened + 4 * MINUTE);
  vi.advanceTimersByTime(60 * MINUTE);
  expect(thereUntil()).toBe(opened + 5 * MINUTE);
});

it.each(['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll'])('merkt an „%s“, dass wieder jemand da ist', async (sign) => {
  const { view, opened, thereUntil } = await open();
  vi.advanceTimersByTime(60 * MINUTE);
  view.dispatchEvent(new Event(sign));
  expect(thereUntil()).toBe(opened + 60 * MINUTE);
});

it('fragt am Handy nicht danach: Dort geht der Bildschirm von selbst aus', async () => {
  vi.useFakeTimers({ now: new Date(2027, 0, 4, 18) });
  const { thereUntil } = await import('../presence');
  vi.advanceTimersByTime(60 * MINUTE);
  expect(thereUntil()).toBe(Date.now());
});

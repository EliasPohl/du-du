// Gestaute Berührungen: Ist ein Handy beschäftigt, reicht React Native mehrere auf einmal weiter, und React kann dazwischen nicht neu
// zeichnen. Hier entsteht dasselbe im Browser, indem alle Ereignisse in einem Rutsch kommen.
import type { Page } from '@playwright/test';

/** `strokes`: Mittellinien im Feld der Strichdaten (1024, y nach oben). `then`: Knopf, auf den gleich danach getippt wird. */
export async function drawAtOnce(page: Page, pad: 'draw-pad' | 'write-pad', strokes: number[][], then?: string) {
  const button = then ? await page.getByRole('button', { name: then, exact: true }).elementHandle() : null;
  await page.getByTestId(pad).evaluate((field, arg) => {
    const box = field.getBoundingClientRect();
    const send = (type: string, s: number[], i: number) => field.dispatchEvent(new MouseEvent(type, {
      bubbles: true, cancelable: true, button: 0, buttons: type === 'mouseup' ? 0 : 1,
      clientX: box.x + (s[i] / 1024) * box.width, clientY: box.y + ((900 - s[i + 1]) / 1024) * box.height,
    }));
    for (const s of arg.strokes) {
      send('mousedown', s, 0);
      for (let i = 2; i < s.length; i += 2) send('mousemove', s, i);
      send('mouseup', s, s.length - 2);
    }
    (arg.button as HTMLElement | null)?.click();
  }, { strokes, button });
}

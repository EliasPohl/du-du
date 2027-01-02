/** Ein Tipp: wann (ms) und wo auf dem Bildschirm (dp). */
export interface Tap { at: number; x: number; y: number }

/** So kurz hintereinander tippt, wer doppelt tippt. iPhones rechnen von sich aus mit 250 ms, Windows mit 500. */
const GAP = 350;
/** So weit rutscht der Finger dabei höchstens. Weniger als ein Knopf breit ist (48 dp): Zwei Knöpfe nebeneinander bleiben zwei Tipps. */
const SLIP = 40;

/** Ist `next` nur die zweite Hälfte eines Doppeltipps? Es zählt die Stelle, nicht der Knopf: Nach dem ersten Tipp steht dort oft schon ein anderer. */
export const isSecondHalf = (last: Tap | undefined, next: Tap) =>
  !!last && Math.abs(next.at - last.at) < GAP && Math.hypot(next.x - last.x, next.y - last.y) < SLIP;

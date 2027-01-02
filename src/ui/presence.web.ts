/** So lange darf man lesen, ohne etwas anzufassen. Danach gilt der Platz vor dem Laptop als leer. */
const QUIET_MS = 5 * 60_000;

let last = Date.now();
if (typeof window !== 'undefined') {
  const touched = () => { last = Date.now(); };
  // „scroll“ gehört dazu: Beim Vorlesen rollt die Seite von selbst mit, und dann hört jemand zu.
  for (const sign of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll']) window.addEventListener(sign, touched, { capture: true, passive: true });
}

export const thereUntil = (): number => Math.min(Date.now(), last + QUIET_MS);

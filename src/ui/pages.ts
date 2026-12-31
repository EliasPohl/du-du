/** Auf welcher Seite die Ansicht steht, oder null zwischen zwei Seiten. Beim Runden darf ein Punkt fehlen. */
export function restingPage(x: number, width: number): number | null {
  if (!width) return null;
  const page = Math.round(x / width);
  return Math.abs(x - page * width) <= 1 ? page : null;
}

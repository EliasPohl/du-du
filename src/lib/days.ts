/** Lokales Datum als 'YYYY-MM-DD'. */
export function dayKey(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function daysBetween(a: string, b: string): number {
  const [ya, ma, da] = a.split('-').map(Number);
  const [yb, mb, db] = b.split('-').map(Number);
  return Math.round((Date.UTC(yb, mb - 1, db) - Date.UTC(ya, ma - 1, da)) / 864e5);
}

/** Lernserie fortschreiben: gleicher Tag = gleich, gestern = +1, sonst neu bei 1. */
export function nextStreak(streak: number, lastDay: string | null, today = dayKey()): number {
  if (!lastDay) return 1;
  const gap = daysBetween(lastDay, today);
  if (gap <= 0) return Math.max(streak, 1);
  if (gap === 1) return streak + 1;
  return 1;
}

/** Serie, wie sie heute angezeigt wird (verfällt erst, wenn gestern nichts gemacht wurde). */
export function currentStreak(streak: number, lastDay: string | null, today = dayKey()): number {
  if (!lastDay) return 0;
  return daysBetween(lastDay, today) <= 1 ? streak : 0;
}

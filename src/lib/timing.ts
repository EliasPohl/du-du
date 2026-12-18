// Mitlesen: Zeitmarken je Wort (aus tools/audio/make-timing.py) lesen und das gerade gesprochene Wort finden.

/** „8,24,,52“ (Hundertstelsekunden, leer = Satzzeichen) → Millisekunden je Wort, null bei Satzzeichen. */
export function parseTiming(s: string): (number | null)[] {
  if (!s) return [];
  return s.split(',').map((x) => (x === '' ? null : Number(x) * 10));
}

/** Index des Wortes, das zur Zeit ms gesprochen wird; null vor dem ersten Wort. */
export function wordAt(starts: (number | null)[], ms: number): number | null {
  let hit: number | null = null;
  for (let i = 0; i < starts.length; i++) {
    const s = starts[i];
    if (s == null) continue;
    if (s > ms) break;
    hit = i;
  }
  return hit;
}

/**
 * Abspieltempo für „langsam“, wenn keine vorab gedehnte Aufnahme da ist: dieselbe Aufnahme wie normal, langsamer mit
 * gleicher Tonhöhe abgespielt (Einstellung „Sehr / Mittel / Etwas“, ADR 0005).
 */
export const slowPlaybackRate = (slowRate: number) => Math.min(1, Math.max(0.5, slowRate));

/**
 * Abspieltempo der vorab gedehnten Datei (ADR 0005, Nachtrag 18.12.): Sie ist schon auf `tempo` gedehnt, die
 * Einstellung ändert nur noch leicht (0,5 / 0,7 / 0,85 → 0,71 / 1 / 1,21). Bei „Mittel“ dehnt das Handy gar nicht mehr.
 */
export const slowFileRate = (slowRate: number, tempo: number) => Math.min(1.25, Math.max(0.7, slowRate / tempo));

/** Bereich [Start, Ende] in ms von Satz `index` in der langsamen Datei; `ms` = Dauer je Satz, kommagetrennt. */
export function slowRange(ms: string, index: number, gap: number): [number, number] | undefined {
  const d = ms.split(',').map(Number);
  if (index < 0 || index >= d.length) return undefined;
  let start = gap;
  for (let i = 0; i < index; i++) start += d[i] + gap;
  return [start, start + d[index]];
}

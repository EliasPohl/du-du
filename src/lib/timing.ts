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

/** Einstellung, für die die langsamen Dateien gesprochen sind: „Mittel“. */
export const SLOW_BASE = 0.7;

/**
 * Abspieltempo der langsamen Datei (ADR 0005, Nachträge 18. und 23.12.): Sie ist schon langsam, die Einstellung
 * ändert nur noch leicht (0,5 / 0,7 / 0,85 → 0,85 / 1 / 1,21). Bei „Mittel“ verändert das Handy nichts.
 */
// Langsamer als 0,85 nicht: stärkeres Dehnen auf dem Handy (Sonic) klingt unsauber, Beschleunigen dagegen nicht.
export const slowFileRate = (slowRate: number, tempo: number) => Math.min(1.25, Math.max(0.85, slowRate / tempo));

/** Bereich [Start, Ende] in ms von Satz `index` in der langsamen Datei; `ms` = Dauer je Satz, kommagetrennt. */
export function slowRange(ms: string, index: number, gap: number): [number, number] | undefined {
  const d = ms.split(',').map(Number);
  if (index < 0 || index >= d.length) return undefined;
  let start = gap;
  for (let i = 0; i < index; i++) start += d[i] + gap;
  return [start, start + d[index]];
}

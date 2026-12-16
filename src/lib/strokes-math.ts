// Reine Rechenhilfen für die Strichfolge (ohne React Native, damit sie testbar sind).

/** Anzahl der Datendateien; ein Zeichen liegt immer in derselben Datei. */
export const BUCKETS = 32;

export const bucketOf = (char: string) => (char.codePointAt(0) ?? 0) % BUCKETS;

export interface CharStrokes {
  /** SVG-Pfade der Striche im 1024er-Raster (y nach oben, wie Make Me a Hanzi). */
  strokes: string[];
  /** Mittellinie je Strich als Punktliste [x, y]. */
  medians: [number, number][][];
}

/** Packt das kompakte Dateiformat [pfade, flache Mittellinien] aus. */
export function unpack(raw: [string[], number[][]]): CharStrokes {
  const [strokes, flat] = raw;
  return {
    strokes,
    medians: flat.map((m) => {
      const pts: [number, number][] = [];
      for (let i = 0; i + 1 < m.length; i += 2) pts.push([m[i], m[i + 1]]);
      return pts;
    }),
  };
}

export const medianPath = (pts: [number, number][]) =>
  pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');

export function medianLength(pts: [number, number][]) {
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return len;
}

/** Dauer eines Strichs in ms: wie hanzi-writer, längere Striche dauern länger, aber nie hektisch. */
export const strokeDuration = (len: number) => Math.round(Math.min(900, Math.max(320, (len + 600) / 2.4)));

/** Startzeit jedes Strichs und Gesamtdauer, mit ruhiger Pause zwischen den Strichen. */
export function timeline(lengths: number[], pause = 350) {
  const starts: number[] = [];
  const durations: number[] = [];
  let t = 0;
  for (const len of lengths) {
    const d = strokeDuration(len);
    starts.push(t);
    durations.push(d);
    t += d + pause;
  }
  return { starts, durations, total: Math.max(0, t - pause) };
}

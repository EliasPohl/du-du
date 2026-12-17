// Schreiben üben: prüft einen gezeichneten Strich gegen die Mittellinie aus Make Me a Hanzi.
// Vorgehen wie hanzi-writer und Skritter: Anfang und Ende in der Nähe, Abstand zur Mittellinie,
// Richtung, Länge und Form (Fréchet-Abstand der normierten Kurven). Reine Rechenhilfen ohne React Native.

export type Pt = [number, number];

/** Bildschirm-Punkt im Kästchen (0…size, y nach unten) in das 1024er-Raster der Strichdaten (y nach oben). */
export const toCharSpace = (x: number, y: number, size: number): Pt => [(x * 1024) / size, 900 - (y * 1024) / size];

const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function pathLength(pts: Pt[]) {
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += dist(pts[i - 1], pts[i]);
  return len;
}

/** Kürzester Abstand eines Punkts zur Strecke a–b. */
function distToSegment(p: Pt, a: Pt, b: Pt) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  if (!l2) return dist(p, a);
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
  return dist(p, [a[0] + t * dx, a[1] + t * dy]);
}

function distToPolyline(p: Pt, line: Pt[]) {
  if (line.length === 1) return dist(p, line[0]);
  let best = Infinity;
  for (let i = 1; i < line.length; i++) best = Math.min(best, distToSegment(p, line[i - 1], line[i]));
  return best;
}

/** n gleichmäßig verteilte Punkte entlang der Kurve. */
export function resample(pts: Pt[], n: number): Pt[] {
  if (pts.length < 2) return Array.from({ length: n }, () => pts[0] ?? [0, 0]);
  const total = pathLength(pts);
  if (!total) return Array.from({ length: n }, () => pts[0]);
  const out: Pt[] = [pts[0]];
  const step = total / (n - 1);
  let acc = 0;
  let i = 1;
  let prev = pts[0];
  for (let k = 1; k < n - 1; k++) {
    const target = k * step;
    while (i < pts.length && acc + dist(prev, pts[i]) < target) {
      acc += dist(prev, pts[i]);
      prev = pts[i];
      i++;
    }
    if (i >= pts.length) break;
    const seg = dist(prev, pts[i]);
    const t = seg ? (target - acc) / seg : 0;
    out.push([prev[0] + t * (pts[i][0] - prev[0]), prev[1] + t * (pts[i][1] - prev[1])]);
  }
  while (out.length < n) out.push(pts[pts.length - 1]);
  return out;
}

/** Verschiebt die Kurve auf ihren Mittelpunkt und skaliert sie auf mittleren Abstand 1 (Form ohne Lage und Größe). */
export function normalize(pts: Pt[]): Pt[] {
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const rms = Math.sqrt(pts.reduce((s, p) => s + (p[0] - cx) ** 2 + (p[1] - cy) ** 2, 0) / pts.length) || 1;
  return pts.map(([x, y]) => [(x - cx) / rms, (y - cy) / rms]);
}

/** Diskreter Fréchet-Abstand: wie weit zwei Kurven auseinanderliegen, wenn man beide in Laufrichtung abgeht. */
export function frechet(a: Pt[], b: Pt[]) {
  const ca: number[][] = a.map(() => b.map(() => -1));
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      const d = dist(a[i], b[j]);
      if (!i && !j) ca[i][j] = d;
      else if (!i) ca[i][j] = Math.max(ca[i][j - 1], d);
      else if (!j) ca[i][j] = Math.max(ca[i - 1][j], d);
      else ca[i][j] = Math.max(Math.min(ca[i - 1][j], ca[i - 1][j - 1], ca[i][j - 1]), d);
    }
  }
  return ca[a.length - 1][b.length - 1];
}

const LIMITS = { startEnd: 250, avgDist: 350, minLength: 0.35, frechet: 0.55 };

export interface StrokeResult {
  ok: boolean;
  /** Was nicht passt, für eine kurze Rückmeldung. */
  reason?: 'kurz' | 'ort' | 'richtung' | 'form';
}

/**
 * Passt ein gezeichneter Strich zur Mittellinie? Beides im 1024er-Raster.
 * Kurze Striche (Punkte) prüfen nur Ort und grobe Richtung: ihre Form sagt bei wenigen Pixeln nichts.
 */
export function matchStroke(user: Pt[], median: Pt[], leniency = 1): StrokeResult {
  const ulen = pathLength(user);
  const mlen = pathLength(median);
  if (user.length < 2 || ulen < 25) return { ok: false, reason: 'kurz' };
  const s = user[0];
  const e = user[user.length - 1];
  const ms = median[0];
  const me = median[median.length - 1];
  if (dist(s, ms) > LIMITS.startEnd * leniency || dist(e, me) > LIMITS.startEnd * leniency) {
    // Anfang und Ende vertauscht: falsche Richtung statt falscher Ort.
    const reversed = dist(s, me) <= LIMITS.startEnd * leniency && dist(e, ms) <= LIMITS.startEnd * leniency;
    return { ok: false, reason: reversed ? 'richtung' : 'ort' };
  }
  const avg = user.reduce((sum, p) => sum + distToPolyline(p, median), 0) / user.length;
  if (avg > LIMITS.avgDist * leniency) return { ok: false, reason: 'ort' };
  if (ulen < mlen * LIMITS.minLength / leniency) return { ok: false, reason: 'kurz' };
  const uv: Pt = [e[0] - s[0], e[1] - s[1]];
  const mv: Pt = [me[0] - ms[0], me[1] - ms[1]];
  const cos = (uv[0] * mv[0] + uv[1] * mv[1]) / ((Math.hypot(...uv) * Math.hypot(...mv)) || 1);
  if (mlen > 120 && cos < 0) return { ok: false, reason: 'richtung' };
  if (mlen > 120) {
    const f = frechet(normalize(resample(user, 24)), normalize(resample(median, 24)));
    if (f > LIMITS.frechet * leniency) return { ok: false, reason: 'form' };
  }
  return { ok: true };
}

/** Index eines anderen, noch offenen Strichs, zu dem der Versuch passt (falsche Reihenfolge), sonst -1. */
export function matchesLater(user: Pt[], medians: Pt[][], from: number) {
  for (let k = from + 1; k < medians.length; k++) if (matchStroke(user, medians[k]).ok) return k;
  return -1;
}

export const HINT_AFTER = 2;

/** Kurze Rückmeldung zu einem Fehlversuch. */
export function feedbackText(reason: StrokeResult['reason'], laterStroke: boolean) {
  if (laterStroke) return 'Richtiger Strich, aber noch nicht dran. Achte auf die Reihenfolge.';
  switch (reason) {
    case 'richtung': return 'Andersherum: Achte auf die Richtung des Strichs.';
    case 'kurz': return 'Etwas länger ziehen.';
    case 'form': return 'Die Form passt noch nicht ganz.';
    default: return 'Der Strich liegt an einer anderen Stelle.';
  }
}

/**
 * Wörter für eine Übungsrunde: zuerst Wörter in der Wiederholung bis zur eigenen Stufe, die am seltensten
 * geschrieben wurden, dann Wörter der Stufe in Listenreihenfolge (häufige zuerst), die noch nie geschrieben wurden.
 */
export function pickWords(opts: {
  level: number; vocab: { hanzi: string; level: number }[]; learning: string[]; written: Record<string, number>; count?: number;
}) {
  const { level, vocab, learning, written, count = 6 } = opts;
  const levelOf = new Map(vocab.map((w) => [w.hanzi, w.level]));
  const fromCards = learning.filter((h) => (levelOf.get(h) ?? 99) <= level)
    .sort((a, b) => (written[a] ?? 0) - (written[b] ?? 0));
  const out: string[] = [];
  for (const h of fromCards) if ((written[h] ?? 0) < 3 && out.length < Math.ceil(count / 2)) out.push(h);
  for (const w of vocab) {
    if (out.length >= count) break;
    if (w.level === level && !written[w.hanzi] && !out.includes(w.hanzi)) out.push(w.hanzi);
  }
  for (const h of fromCards) if (out.length < count && !out.includes(h)) out.push(h);
  return out;
}

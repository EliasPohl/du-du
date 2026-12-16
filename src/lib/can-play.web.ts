// Im Browser prüfen: ältere Safari-Versionen spielen Ogg Opus nicht ab (https://caniuse.com/opus).
// Dann liest die Gerätestimme vor.
let cached: boolean | undefined;

export function canPlayRecordings(): boolean {
  if (cached !== undefined) return cached;
  try {
    const a = typeof Audio !== 'undefined' ? new Audio() : undefined;
    cached = !!a && a.canPlayType('audio/ogg; codecs="opus"') !== '';
  } catch {
    cached = false;
  }
  return cached;
}

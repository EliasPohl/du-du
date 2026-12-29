// Liest aus einer TrueType-Datei, welche Zeichen sie enthält (Tabelle „cmap“, Formate 4 und 12). Mehr braucht check-font.mjs nicht.

/** @param {Buffer} font @returns {Set<string>} */
export function fontChars(font) {
  const chars = new Set();
  const tables = font.readUInt16BE(4);
  let cmap = -1;
  for (let i = 0; i < tables; i++) if (font.toString('latin1', 12 + i * 16, 16 + i * 16) === 'cmap') cmap = font.readUInt32BE(20 + i * 16);
  if (cmap < 0) throw new Error('Keine Schrift: Tabelle „cmap“ fehlt.');
  const seen = new Set();
  for (let i = 0; i < font.readUInt16BE(cmap + 2); i++) {
    const at = cmap + font.readUInt32BE(cmap + 8 + i * 8);
    if (seen.has(at)) continue;
    seen.add(at);
    const format = font.readUInt16BE(at);
    if (format === 4) segments(font, at, chars);
    else if (format === 12) groups(font, at, chars);
  }
  return chars;
}

function segments(font, at, chars) {
  const n = font.readUInt16BE(at + 6) / 2;
  const ends = at + 14, starts = ends + n * 2 + 2, deltas = starts + n * 2, offsets = deltas + n * 2;
  for (let s = 0; s < n; s++) {
    const start = font.readUInt16BE(starts + s * 2), end = font.readUInt16BE(ends + s * 2);
    const delta = font.readUInt16BE(deltas + s * 2), offset = font.readUInt16BE(offsets + s * 2);
    for (let c = start; c <= end && c < 0xffff; c++) {
      const own = offset ? font.readUInt16BE(offsets + s * 2 + offset + (c - start) * 2) : c;
      if (own && ((own + delta) & 0xffff)) chars.add(String.fromCodePoint(c)); // Nummer 0 heißt: Zeichen fehlt
    }
  }
}

function groups(font, at, chars) {
  for (let g = 0; g < font.readUInt32BE(at + 12); g++) {
    const start = font.readUInt32BE(at + 16 + g * 12), end = font.readUInt32BE(at + 20 + g * 12);
    for (let c = start; c <= end; c++) chars.add(String.fromCodePoint(c));
  }
}

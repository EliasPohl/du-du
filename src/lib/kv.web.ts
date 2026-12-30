/** Web-Vorschau: localStorage statt SQLite (spart die WASM-Einrichtung). Wirft nie, auch wenn der Browser den Zugriff sperrt oder voll ist. */
export const kv = {
  /** null: gibt es nicht. undefined: lässt sich gerade nicht lesen. */
  get: (key: string): string | null | undefined => {
    try { return typeof localStorage === 'undefined' ? null : localStorage.getItem(key); } catch { return undefined; }
  },
  /** Hat es geklappt? */
  set: (key: string, value: string): boolean => {
    try { localStorage.setItem(key, value); return true; } catch { return false; }
  },
};

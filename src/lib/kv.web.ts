import type { Kv } from './kv';

/** Was dieses Fenster zuletzt gelesen oder geschrieben hat. Steht im Speicher etwas anderes, war ein anderes Fenster dran. */
const known = new Map<string, string | null | undefined>();

const read = (key: string): string | null | undefined => {
  try { return typeof localStorage === 'undefined' ? null : localStorage.getItem(key); } catch { return undefined; }
};

let asked = false;
/**
 * Bittet den Browser einmal je Besuch, den Lernstand zu behalten. Ohne das darf er ihn löschen, wenn der Platz knapp wird. Chrome, Edge und
 * Safari entscheiden still. Firefox würde mitten im Lernen nachfragen, darum dort nicht.
 */
const keep = () => {
  if (asked || /Firefox\//.test(navigator.userAgent)) return;
  asked = true;
  // Ohne https gibt es das nicht.
  (navigator.storage as StorageManager | undefined)?.persist?.().catch(() => {});
};

/** Web-Version: localStorage statt SQLite (spart die WASM-Einrichtung). Wirft nie, auch wenn der Browser den Zugriff sperrt oder voll ist. */
export const kv: Kv = {
  get: (key) => {
    const value = read(key);
    known.set(key, value);
    return value;
  },
  set: (key, value) => {
    try { localStorage.setItem(key, value); } catch { return false; }
    known.set(key, value);
    keep();
    return true;
  },
  watch: (key, changed) => {
    const look = () => { if (read(key) !== known.get(key)) changed(); };
    // „storage“ meldet der Browser allen anderen Fenstern. Ein Reiter im Hintergrund kann dabei schlafen, darum noch einmal beim Zurückkommen.
    window.addEventListener('storage', look);
    window.addEventListener('pageshow', look);
    document.addEventListener('visibilitychange', look);
  },
};

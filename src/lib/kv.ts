import Storage from 'expo-sqlite/kv-store';

/**
 * Synchroner Schlüssel-Wert-Speicher (SQLite auf dem Handy). Beides wirft nie: Ist kein Platz mehr da, läuft die App mit dem weiter,
 * was sie im Kopf hat.
 */
export const kv = {
  /** null: gibt es nicht. undefined: lässt sich gerade nicht lesen. */
  get: (key: string): string | null | undefined => { try { return Storage.getItemSync(key); } catch { return undefined; } },
  /** Hat es geklappt? */
  set: (key: string, value: string): boolean => { try { Storage.setItemSync(key, value); return true; } catch { return false; } },
};

import Storage from 'expo-sqlite/kv-store';

/**
 * Synchroner Schlüssel-Wert-Speicher (SQLite auf dem Handy). Er wirft nie: Ist kein Platz mehr da, läuft die App mit dem weiter,
 * was sie im Kopf hat.
 */
export type Kv = {
  /** null: gibt es nicht. undefined: lässt sich gerade nicht lesen. */
  get: (key: string) => string | null | undefined;
  /** Hat es geklappt? */
  set: (key: string, value: string) => boolean;
  /** Ruft an, wenn ein anderes Fenster den Wert geändert hat. Gibt es nur im Browser, auf dem Handy läuft die App nie zweimal. */
  watch?: (key: string, changed: () => void) => void;
};

export const kv: Kv = {
  get: (key) => { try { return Storage.getItemSync(key); } catch { return undefined; } },
  set: (key, value) => { try { Storage.setItemSync(key, value); return true; } catch { return false; } },
};

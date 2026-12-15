import Storage from 'expo-sqlite/kv-store';

/** Synchroner Schlüssel-Wert-Speicher (SQLite auf dem Handy). */
export const kv = {
  get: (key: string): string | null => Storage.getItemSync(key),
  set: (key: string, value: string): void => Storage.setItemSync(key, value),
};

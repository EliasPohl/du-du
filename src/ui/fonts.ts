import { type FontSource, useFonts } from 'expo-font';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/** So lange wartet die Web-Version beim Start höchstens auf ihre Schriften. */
const WAIT_MS = 3000;

/**
 * true, sobald sich die App zeigen darf: Die Schriften sind da, oder es geht ohne sie. Im Browser kommen sie aus dem Netz, die beiden
 * chinesischen sind zusammen 1,4 MB groß. Fehlt eine oder dauert sie länger als zwölf Sekunden, meldet `useFonts` einen Fehler und
 * danach nie wieder „geladen“, die Seite bliebe für immer weiß (Issue #156). Kommt eine Schrift später, setzt der Browser sie von selbst ein.
 */
export function useFontsReady(fonts: Record<string, FontSource>): boolean {
  const [loaded, error] = useFonts(fonts);
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const timer = setTimeout(() => setLate(true), WAIT_MS);
    return () => clearTimeout(timer);
  }, []);
  return loaded || error != null || late;
}

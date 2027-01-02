import { clearInitialURL, getLinkingURL } from 'expo-linking';
import { usePathname } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

/** Die offene Seite. Gilt, solange das Programm läuft, auch wenn Android das Fenster neu anlegt, etwa nach dem Ändern der Schriftgröße. */
let here: string | undefined;

/** Mit welcher Seite die App auf Android anfängt. `Linking.getInitialURL()` nennt nur den Link, mit dem das Fenster einmal angelegt wurde. */
export const firstPage = () => getLinkingURL() ?? here ?? '/';

/** Merkt sich die offene Seite. Ein Link gilt nur, bis man die App verlässt, sonst führte er bei jedem neuen Fenster auf dieselbe Seite. */
export function useStartLink() {
  const path = usePathname();
  useEffect(() => { here = path; }, [path]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => { if (state === 'background') clearInitialURL(); });
    return () => sub.remove();
  }, []);
}

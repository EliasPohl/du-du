import { reloadAppAsync } from 'expo';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

/** Ein Fehler hier träfe das Wurzel-Layout und damit jeden Start. Ohne Namen bleibt es beim alten Verhalten. */
const zone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return undefined; } };

/**
 * Nach einem Flug: Auf dem Handy liest Hermes die Zeitzone nur einmal je Start (`resetTimezoneCache` in hermes-interfaces.h, niemand ruft
 * es auf). Kommt die App danach aus dem Hintergrund zurück, gälte für Gruß, Lerntag und Erinnerung weiter die Uhr von zu Hause. Darum
 * startet sie dann einmal neu. Der Browser stellt sich selbst um.
 */
export function useRestartInNewTimeZone() {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const atStart = zone();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active' && zone() !== atStart) void reloadAppAsync(); });
    return () => sub.remove();
  }, []);
}

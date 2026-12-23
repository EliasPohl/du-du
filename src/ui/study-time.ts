import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { AppState } from 'react-native';
import { actions } from '@/lib/store';

/**
 * Zählt die Lernzeit, solange dieser Bildschirm vorn ist. Gesperrtes Handy oder andere App zählen nicht;
 * beim Verlassen wird gleich gespeichert, damit nichts verloren geht, wenn Android die App beendet.
 */
export function useStudyTime() {
  useFocusEffect(useCallback(() => {
    let from: number | null = Date.now();
    const save = () => {
      if (from === null) return;
      const min = (Date.now() - from) / 60_000;
      from = null;
      if (min >= 0.05) actions.addMinutes(min);
    };
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') from ??= Date.now(); else save(); });
    return () => { sub.remove(); save(); };
  }, []));
}

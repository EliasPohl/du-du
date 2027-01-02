import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { AppState } from 'react-native';
import { actions } from '@/lib/store';
import { thereUntil } from './presence';

const MINUTE = 60_000;

/**
 * Zählt die Lernzeit, solange dieser Bildschirm vorn ist. Gesperrtes Handy oder andere App zählen nicht.
 * Gespeichert wird jede Minute und beim Verlassen: So geht nichts verloren, wenn Android die App beendet, und jede Minute zählt zu ihrem Tag,
 * auch kurz vor Mitternacht. Mehr als eine Minute auf einmal gibt es nicht. Ein zugeklappter Laptop meldet nämlich nicht, dass er schläft,
 * sonst wären die Stunden bis zum Aufklappen alle Lernzeit. Steht er offen da und niemand fasst ihn an, zählt nach ein paar Minuten nichts mehr.
 */
export function useStudyTime() {
  useFocusEffect(useCallback(() => {
    let from: number | null = Date.now();
    const save = () => {
      if (from === null) return;
      const min = Math.min(thereUntil() - from, MINUTE) / MINUTE;
      from = null;
      if (min >= 0.05) actions.addMinutes(min);
    };
    const timer = setInterval(() => { if (from !== null) { save(); from = Date.now(); } }, MINUTE);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') from ??= Date.now(); else save(); });
    return () => { clearInterval(timer); sub.remove(); save(); };
  }, []));
}

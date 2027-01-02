import { useIsFocused } from 'expo-router';
import { useEffect, useEffectEvent } from 'react';
import { AppState, Platform } from 'react-native';
import { onSoundCut, soundCut, stopSpeaking } from '@/lib/speech';

/**
 * Ruft `cut`, wenn der Ton aufhört, ohne dass die App ihn angehalten hat: Anruf, Musik aus einer anderen App, Kopfhörer ab, App verlassen.
 * Ist die Seite nicht mehr vorn, hält der Baustein ihn selbst an (`left`): Man hat sie verlassen, oder im Browser liegt die für Feedback darüber.
 */
export function useSoundCut(cut: (left: boolean) => void) {
  const now = useEffectEvent(cut), front = useIsFocused();
  useEffect(() => onSoundCut(() => now(false)), []);
  useEffect(() => {
    if (!front) return;
    return () => { stopSpeaking(); now(true); };
  }, [front]);
}

/**
 * Einmal im Wurzel-Layout: Wer die App verlässt, hat aufgehört zuzuhören. Sonst redete sie beim Zurückkommen von selbst weiter, auch Stunden später.
 * Im Browser liest sie in einem anderen Tab weiter, so kennt man es von dort.
 */
export function useQuietWhenLeft() {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = AppState.addEventListener('change', (s) => { if (s === 'background') soundCut(); });
    return () => sub.remove();
  }, []);
}

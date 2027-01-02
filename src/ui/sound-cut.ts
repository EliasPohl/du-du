import { useEffect, useEffectEvent } from 'react';
import { AppState, Platform } from 'react-native';
import { onSoundCut, soundCut } from '@/lib/speech';

/** Ruft `cut`, wenn der Ton aufhört, ohne dass die App ihn angehalten hat: Anruf, Musik aus einer anderen App, Kopfhörer ab, App verlassen. */
export function useSoundCut(cut: () => void) {
  const now = useEffectEvent(cut);
  useEffect(() => onSoundCut(() => now()), []);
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

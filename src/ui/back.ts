import { router, usePathname } from 'expo-router';
import { useEffect, useEffectEvent } from 'react';
import { BackHandler } from 'react-native';
import { getState } from '@/lib/store';

/** Hier fängt die App an. Die Zurück-Taste des Handys verlässt sie von hier aus, wie man es kennt. */
const FIRST = ['/', '/onboarding', '/tour'];

/** Eine Seite zurück. Liegt keine darunter (über einen Link geöffnet, im Browser neu geladen), geht es zur Startseite. */
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace(getState().settings.level == null ? '/onboarding' : '/');
}

/**
 * Die Zurück-Taste des Handys tut dasselbe wie der Pfeil in der Kopfzeile. Ohne das schloss sie die App, wenn eine Seite über einen Link
 * geöffnet war, während der Pfeil zur Startseite führte. Gehört in das Wurzel-Layout: Wer sich später meldet, kommt zuerst dran.
 */
export function useBackKey() {
  const path = usePathname();
  const back = useEffectEvent(() => {
    if (router.canGoBack() || FIRST.includes(path)) return false;
    goBack();
    return true;
  });
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => back());
    return () => sub.remove();
  }, []);
}

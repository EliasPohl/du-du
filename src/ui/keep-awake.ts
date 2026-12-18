import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect } from 'react';

/**
 * Hält den Bildschirm an, solange `on` wahr ist (beim Vorlesen und beim Zuhören), wie Du Chinese und
 * Musik-Apps mit Mitlesen. Danach gilt wieder die normale Bildschirmzeit des Handys.
 * Fehler (z. B. Browser ohne Wake Lock) sind egal: Dann geht der Bildschirm eben wie sonst aus.
 */
export function useKeepAwakeWhile(on: boolean, tag: string) {
  useEffect(() => {
    if (!on) return;
    activateKeepAwakeAsync(tag).catch(() => {});
    return () => { deactivateKeepAwake(tag).catch(() => {}); };
  }, [on, tag]);
}

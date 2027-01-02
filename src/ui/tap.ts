import { NavigationContext } from 'expo-router/react-navigation';
import { useContext, useRef, type ContextType } from 'react';
import { Platform, type GestureResponderEvent } from 'react-native';
import { isSecondHalf, type Tap } from '@/lib/tap';

/** Der letzte Tipp, der gezählt hat, egal auf welchem Bildschirm. */
let last: Tap | undefined;

/**
 * Zählt dieser Tipp? Wer doppelt tippt, meint einmal: Sonst ginge das Vorlesen an und gleich wieder aus und ein Wort-Fenster auf und
 * gleich wieder zu (Issue #198). Die Zeit kommt vom Glas, nicht von der Uhr: Ein beschäftigtes Handy reicht den zweiten Tipp oft viel
 * später weiter. Tastatur und Vorlesefunktion nennen keine Stelle, ihre Tipps zählen immer. Im Browser fehlt bei der Eingabetaste auf
 * Reitern, Auswahlfeldern und Schaltern sogar `nativeEvent` (Issue #200).
 */
export function counts({ nativeEvent: touch, timeStamp }: GestureResponderEvent) {
  const tap = { at: touch?.timestamp ?? timeStamp, x: touch?.pageX || NaN, y: touch?.pageY || NaN };
  if (isSecondHalf(last, tap)) return false;
  last = tap;
  return true;
}

/** Ist der Bildschirm schon verlassen? Reiter zählen nicht mit: Beim Wischen sind kurz zwei zu sehen, und beide sollen reagieren. */
const isLeft = (screen: ContextType<typeof NavigationContext>) => (screen?.getState().type === 'tab' ? screen.getParent() : screen)?.isFocused() === false;

/** Handy: sobald es wieder Luft hat, also alles neu gezeichnet ist. Im Browser kommt jeder Klick einzeln an, da genügt die laufende Aufgabe. */
const whenIdle = (then: () => void) => { if (Platform.OS === 'web') setTimeout(then, 0); else requestIdleCallback(then, { timeout: 500 }); };

/**
 * Die Aktion eines Knopfs, die auf einen Doppeltipp nur einmal folgt. Auch ohne Stelle zählt ein zweiter Tipp nicht, solange auf den ersten
 * noch nichts neu gezeichnet ist (dann hängt am Knopf noch dieselbe Aktion) oder wenn der erste schon weitergeblättert hat und nur das alte
 * Bild noch dasteht. Sonst ginge eine Geschichte zweimal auf.
 */
export function useTap(onPress?: () => void) {
  const screen = useContext(NavigationContext), ran = useRef<() => void>(undefined);
  return onPress && ((e: GestureResponderEvent) => {
    if (ran.current === onPress || isLeft(screen) || !counts(e)) return;
    ran.current = onPress;
    whenIdle(() => { ran.current = undefined; });
    onPress();
  });
}

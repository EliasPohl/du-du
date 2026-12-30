import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * So weit ragt die offene Tastatur in den Bildschirm, gemessen ab dem unteren Rand, den SafeAreaView schon frei lässt. Geschlossen ist es 0,
 * im Browser immer. Android zeichnet Apps heute bis an den Rand und macht für die Tastatur keinen Platz mehr: Ohne das hier läge der Knopf
 * unten dahinter.
 */
export function useKeyboardHeight(): number {
  const { bottom } = useSafeAreaInsets();
  const [height, setHeight] = useState(0);
  useEffect(() => {
    // Das iPhone meldet die Tastatur, bevor sie aufgeht, Android erst danach.
    const [opens, closes] = Platform.OS === 'ios' ? (['keyboardWillShow', 'keyboardWillHide'] as const) : (['keyboardDidShow', 'keyboardDidHide'] as const);
    const show = Keyboard.addListener(opens, (e) => setHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener(closes, () => setHeight(0));
    return () => { show.remove(); hide.remove(); };
  }, []);
  // Das iPhone zählt den Rand unten mit, Android nicht.
  return Platform.OS === 'ios' ? Math.max(0, height - bottom) : height;
}

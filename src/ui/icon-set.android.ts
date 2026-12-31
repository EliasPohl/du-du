import glyphs from '@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/MaterialCommunityIcons.json';
import { createElement } from 'react';
import { Text } from 'react-native';

/**
 * Dieselben Symbole wie in icon-set.ts. Auf Android steckt ihre Schrift fest in der App (app.json), darum genügt ein einfacher Text.
 *
 * Der Baustein aus `@expo/vector-icons` fragt vorher, ob die Schrift geladen ist, und zeichnet sonst nichts. Auf Android 7 heißt die Antwort
 * immer nein: `expo-font` sucht im Ordner „fonts/“, und mit dem Schrägstrich findet das alte Android dort nichts (Issue #162).
 */
export function IconSet({ name, size, color, ...rest }: { name: keyof typeof glyphs; size: number; color: string; 'aria-hidden'?: boolean }) {
  const style = { fontFamily: 'MaterialCommunityIcons', fontSize: size, color };
  return createElement(Text, { ...rest, selectable: false, allowFontScaling: false, style }, String.fromCodePoint(glyphs[name]));
}

import type { FontSource } from 'expo-font';
import { Platform } from 'react-native';
import { IconSet } from './icon-set';

/**
 * Schriften, die iPhone und Browser beim Start laden. In der Android-App stecken dieselben Dateien schon drin (font-files.android.ts).
 *
 * Die Symbole laden auf dem iPhone vor dem ersten Bild mit, sonst rücken Texte neben ihnen beim Start zur Seite und brechen neu um
 * (Issue #134). Der Browser zeigt die Seite schon ohne sie, dort wären 1,3 MB eine spürbare Wartezeit.
 */
export const FONT_FILES: Record<string, FontSource> = {
  'Figtree-400': require('../../assets/fonts/Figtree-400.ttf'),
  'Figtree-600': require('../../assets/fonts/Figtree-600.ttf'),
  'Figtree-700': require('../../assets/fonts/Figtree-700.ttf'),
  'Figtree-800': require('../../assets/fonts/Figtree-800.ttf'),
  'NotoSerifSC-500': require('../../assets/fonts/NotoSerifSC-500.ttf'),
  'NotoSerifSC-700': require('../../assets/fonts/NotoSerifSC-700.ttf'),
  ...(Platform.OS === 'web' ? {} : IconSet.font),
};

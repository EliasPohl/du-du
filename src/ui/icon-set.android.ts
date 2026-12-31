import glyphs from '@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/MaterialCommunityIcons.json';
import createIconSet from '@expo/vector-icons/createIconSet';

/** Dieselben Symbole wie in icon-set.ts, aber ohne Schriftdatei: Die steckt fest in der App (app.json) und wäre sonst zweimal dabei. */
export const IconSet = createIconSet(glyphs, 'MaterialCommunityIcons', '');

// Suchfeld für Wörter in den Tabs „Wörter“ und „Schreiben“.
import { useEffect, useRef, useState } from 'react';
import { Platform, TextInput, View, type StyleProp, type TextInputInstance, type ViewStyle } from 'react-native';
import { ALL_WORDS } from '@/lib/data';
import { prepareSearch } from '@/lib/search';
import { Icon, IconButton } from './kit';
import { font, useTheme } from './theme';

// Das iPhone macht aus Pinyin sonst deutsche Wörter und schreibt den Anfang groß. Auf Android schaltet dieselbe Einstellung alle
// Vorschläge der Tastatur ab, darum gilt sie dort nicht.
const AS_TYPED = Platform.OS === 'android' ? null : ({ autoCorrect: false, spellCheck: false, autoCapitalize: 'none' } as const);

/**
 * `value` ist der Suchtext der Seite. Zurück ins Feld geht er nur, wenn die Seite ihn leert: Bekommt ein Feld auf dem iPhone jeden
 * Buchstaben zurück, springt beim schnellen Tippen der Cursor, und Buchstaben fehlen (https://github.com/facebook/react-native/issues/44157).
 */
export function SearchField({ value, onChange, label, style }: {
  value: string; onChange: (text: string) => void; label: string; style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  const input = useRef<TextInputInstance>(null);
  const typed = useRef('');
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (value || !typed.current) return;
    typed.current = '';
    input.current?.clear();
  }, [value]);
  // Wer ins Feld tippt, sucht gleich. Bis die Tastatur da ist, entsteht das Verzeichnis dazu.
  useEffect(() => (focused ? prepareSearch(ALL_WORDS) : undefined), [focused]);
  // Im Browser nähme der Knopf dem Feld den Cursor. Wer löscht, will aber gleich weitertippen.
  const clear = () => { onChange(''); if (Platform.OS === 'web') input.current?.focus(); };
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.card, borderRadius: 16, paddingLeft: 14 }, style]}>
      <Icon name="magnify" color={c.soft} />
      <TextInput ref={input} onChangeText={(t) => { typed.current = t; onChange(t); }} onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)} placeholder="Suchen: 猫, mao, Katze" accessibilityLabel={label}
        placeholderTextColor={c.soft} returnKeyType="search" {...AS_TYPED}
        style={{ flex: 1, paddingHorizontal: 10, minHeight: 52, fontSize: 18, color: c.ink, fontFamily: font[400] }} />
      {!!value && <IconButton icon="close-circle" label="Suche löschen" color={c.soft} onPress={clear} />}
    </View>
  );
}

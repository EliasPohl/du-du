// Runder Feedback-Knopf oben rechts in der Kopfzeile, nur in der Web-Vorschau (z. B. iPhone über GitHub Pages).
// Oben rechts ist auf allen Bildschirmen frei; an den Seiten lägen Text, Sterne oder Knöpfe darunter.
import { router, usePathname } from 'expo-router';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLayout } from './layout';
import { Icon, PressableScale } from './kit';
import { touch, useTheme } from './theme';

// Wiederholen hat oben eigene Pfeile, Einstieg und Einführung sollen ungestört bleiben.
const HIDDEN = ['/feedback', '/onboarding', '/tour', '/review'];

export function FeedbackTab() {
  const { c } = useTheme();
  const path = usePathname();
  const insets = useSafeAreaInsets();
  const { wide } = useLayout(); // am Laptop steht Feedback im Menü links
  if (Platform.OS !== 'web' || wide || HIDDEN.some((h) => path.startsWith(h))) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', right: 8, top: insets.top + 4 }}>
      <PressableScale label="Feedback geben" testID="feedback-tab"
        onPress={() => router.push({ pathname: '/feedback', params: { from: path } })}
        style={{ width: touch.min, height: touch.min, borderRadius: touch.min / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: c.redBg }}>
        <Icon name="message-processing-outline" size={24} color={c.red} />
      </PressableScale>
    </View>
  );
}

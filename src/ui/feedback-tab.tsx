// Schmaler Feedback-Reiter am rechten Rand, nur in der Web-Vorschau (z. B. iPhone über GitHub Pages).
import { router, usePathname } from 'expo-router';
import { Platform, View } from 'react-native';
import { Icon, PressableScale } from './kit';
import { touch, useTheme } from './theme';

const HIDDEN = ['/feedback', '/onboarding', '/tour'];

export function FeedbackTab() {
  const { c } = useTheme();
  const path = usePathname();
  if (Platform.OS !== 'web' || HIDDEN.some((h) => path.startsWith(h))) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', right: 0, top: '42%' }}>
      <PressableScale label="Feedback geben" testID="feedback-tab"
        onPress={() => router.push({ pathname: '/feedback', params: { from: path } })}
        style={{ width: touch.min, height: 64, borderTopLeftRadius: 18, borderBottomLeftRadius: 18, alignItems: 'center', justifyContent: 'center',
          backgroundColor: c.red, shadowColor: c.shadow, shadowOpacity: 0.18, shadowRadius: 10, shadowOffset: { width: -2, height: 2 } }}>
        <Icon name="message-processing-outline" size={24} color={c.onRed} />
      </PressableScale>
    </View>
  );
}

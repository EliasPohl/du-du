import { Tabs } from 'expo-router/js-tabs';
import { Text, type ColorValue } from 'react-native';
import { font, useTheme, zh } from '@/ui/theme';

// Tab-Symbole sind Schriftzeichen: 读 lesen, 字 Wörter, 我 ich/Stand.
function icon(char: string) {
  function TabIcon({ color }: { color: ColorValue }) {
    return <Text style={{ fontSize: 26, lineHeight: 34, color, fontFamily: zh[700] }}>{char}</Text>;
  }
  return TabIcon;
}

export default function TabsLayout() {
  const { c } = useTheme();
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: c.red,
      tabBarInactiveTintColor: c.soft,
      tabBarStyle: { backgroundColor: c.card, borderTopColor: c.line, height: 76, paddingTop: 8 },
      tabBarLabelStyle: { fontSize: 14, fontFamily: font[700], paddingBottom: 8 },
      tabBarItemStyle: { minHeight: 56 },
      animation: 'fade',
    }}>
      <Tabs.Screen name="index" options={{ title: 'Lesen', tabBarIcon: icon('读'), tabBarAccessibilityLabel: 'Lesen' }} />
      <Tabs.Screen name="words" options={{ title: 'Wörter', tabBarIcon: icon('字'), tabBarAccessibilityLabel: 'Wörter' }} />
      <Tabs.Screen name="me" options={{ title: 'Stand', tabBarIcon: icon('我'), tabBarAccessibilityLabel: 'Stand' }} />
    </Tabs>
  );
}

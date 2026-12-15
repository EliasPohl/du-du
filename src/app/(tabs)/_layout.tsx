import { Tabs } from 'expo-router/js-tabs';
import { Text, type ColorValue } from 'react-native';
import { useTheme } from '@/ui/theme';

// Tab-Symbole sind Schriftzeichen: 读 lesen, 字 Wörter, 我 ich/Stand.
function icon(char: string) {
  function TabIcon({ color }: { color: ColorValue }) {
    return <Text style={{ fontSize: 24, color, fontWeight: '700' }}>{char}</Text>;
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
      tabBarStyle: { backgroundColor: c.paper, borderTopColor: c.line, height: 72, paddingTop: 6 },
      tabBarLabelStyle: { fontSize: 14, fontWeight: '600', paddingBottom: 6 },
    }}>
      <Tabs.Screen name="index" options={{ title: 'Lesen', tabBarIcon: icon('读') }} />
      <Tabs.Screen name="words" options={{ title: 'Wörter', tabBarIcon: icon('字') }} />
      <Tabs.Screen name="me" options={{ title: 'Stand', tabBarIcon: icon('我') }} />
    </Tabs>
  );
}

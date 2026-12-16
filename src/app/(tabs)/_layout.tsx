import { Tabs } from 'expo-router/js-tabs';
import { Text, View, type ColorValue } from 'react-native';
import { font, useTheme, zh } from '@/ui/theme';

// Tab-Symbole sind Schriftzeichen: 读 lesen, 字 Wörter, 我 ich/Stand.
// Der gewählte Tab bekommt eine weiche Markierung hinter dem Zeichen (wie Material 3).
function icon(char: string) {
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    const { c } = useTheme();
    return (
      <View style={{ width: 64, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center',
        backgroundColor: focused ? c.redBg : 'transparent' }}>
        <Text style={{ fontSize: 24, lineHeight: 32, color, fontFamily: zh[700] }}>{char}</Text>
      </View>
    );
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
      tabBarStyle: { backgroundColor: c.paper, borderTopWidth: 0, height: 84, paddingTop: 10, elevation: 0,
        shadowColor: c.shadow, shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: -4 } },
      tabBarLabelStyle: { fontSize: 13, fontFamily: font[700], paddingBottom: 10, marginTop: 4 },
      tabBarItemStyle: { minHeight: 56 },
      animation: 'fade',
    }}>
      <Tabs.Screen name="index" options={{ title: 'Lesen', tabBarIcon: icon('读'), tabBarAccessibilityLabel: 'Lesen' }} />
      <Tabs.Screen name="words" options={{ title: 'Wörter', tabBarIcon: icon('字'), tabBarAccessibilityLabel: 'Wörter' }} />
      <Tabs.Screen name="me" options={{ title: 'Stand', tabBarIcon: icon('我'), tabBarAccessibilityLabel: 'Stand' }} />
    </Tabs>
  );
}

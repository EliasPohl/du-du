import { useIsFocused } from 'expo-router';
import { TopTabs, type MaterialTopTabBarProps } from 'expo-router/js-top-tabs';
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLayout } from '@/ui/layout';
import '@/ui/pager';
import { TABS } from '@/ui/side-nav';
import { counts } from '@/ui/tap';
import { font, useTheme, zh } from '@/ui/theme';

// Vier Tabs, zwischen denen man auch wischen kann (Elias-Wunsch, wie bei WhatsApp oder Google Fotos).
// Technik: Expo Routers TopTabs (react-native-tab-view), Leiste unten. Auf Android blättert der native pager-view.
// Im Browser nur auf Touch-Geräten (Handy, Tablet); Safaris Zurück-Wischen vom Rand bleibt davon unberührt.
const touchWeb = Platform.OS === 'web' && typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
// Tab-Symbole sind Schriftzeichen: 读 lesen, 字 Wörter, 写 schreiben, 我 ich (Fortschritt und Einstellungen).
const CHAR: Record<string, string> = Object.fromEntries(TABS.map((t) => [t.path.slice(1) || 'index', t.char]));

/**
 * Untere Leiste im Stil von Material 3: weiche Markierung hinter dem Zeichen.
 * Die Markierung blendet beim Wischen mit der Seitenposition über, so sieht man, wohin es geht.
 */
function TabBar({ state, descriptors, emitter, navigateToTab, position }: MaterialTopTabBarProps) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: c.paper, paddingTop: 10,
      paddingBottom: Math.max(insets.bottom, 10), paddingLeft: insets.left, paddingRight: insets.right,
      shadowColor: c.shadow, shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: -4 } }}>
      {state.routes.map((route, i) => {
        const focused = state.index === i;
        const { options } = descriptors[route.key];
        const title = options.title ?? route.name;
        const color = focused ? c.red : c.soft;
        const pill = position.interpolate({ inputRange: [i - 1, i, i + 1], outputRange: [0, 1, 0], extrapolate: 'clamp' });
        return (
          <Pressable key={route.key} accessibilityRole="tab" accessibilityLabel={title} aria-selected={focused}
            accessibilityState={{ selected: focused }}
            onPress={(tap) => {
              if (!counts(tap)) return;
              const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !e.defaultPrevented) navigateToTab(route.key);
            }}
            style={{ flex: 1, alignItems: 'center', minHeight: 56, gap: 4 }}>
            <View style={{ width: 64, height: 34, alignItems: 'center', justifyContent: 'center' }}>
              <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 17, backgroundColor: c.redBg, opacity: pill }} />
              {/* Das Zeichen ist hier ein Symbol und wächst nicht mit. Der Name nur so weit, dass „Schreiben“ noch in eine Zeile passt. */}
              <Text allowFontScaling={false} style={{ fontSize: 24, lineHeight: 32, color, fontFamily: zh[700] }}>{CHAR[route.name] ?? '•'}</Text>
            </View>
            <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={{ fontSize: 13, fontFamily: font[700], color }}>{title}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Pause vor dem ersten und vor jedem weiteren Reiter, in Millisekunden. In jeder Lücke kann die App auf ein Tippen antworten. */
const FIRST_AHEAD = 1200, NEXT_AHEAD = 500;
/**
 * So viele Reiter dürfen schon entstehen, bevor man sie öffnet: erst „Lesen“, dann mit Abstand die anderen. Seit Expo SDK 58 baut `lazy` eine
 * Seite sonst erst beim Öffnen, und auf einem langsamen Handy wischt man beim ersten Mal auf eine leere (ADR 0007). Im Browser ist jede
 * Seite eine eigene Datei, dort lädt sie weiter erst, wenn man sie braucht.
 */
function useTabsAhead(): number {
  const [ahead, setAhead] = useState(0);
  useEffect(() => {
    if (Platform.OS === 'web' || ahead >= TABS.length - 1) return undefined;
    const timer = setTimeout(() => setAhead(ahead + 1), ahead ? NEXT_AHEAD : FIRST_AHEAD);
    return () => clearTimeout(timer);
  }, [ahead]);
  return ahead;
}

/**
 * Im Browser liegen die anderen Reiter fertig neben dem offenen. Ohne `inert` kam die Tabulator-Taste auf ihre unsichtbaren Knöpfe, und der
 * Browser schob sie ins Bild: Die ganze Seite war verrutscht. In der App hält der Umblätterer die Nachbarn heraus.
 */
function OpenOnly({ children }: { children: ReactNode }) {
  const open = useIsFocused();
  return <View style={{ flex: 1 }} {...{ inert: !open }}>{children}</View>;
}

export default function TabsLayout() {
  const { c } = useTheme();
  const { wide } = useLayout();
  const ahead = useTabsAhead();
  return (
    <TopTabs
      tabBarPosition="bottom"
      screenLayout={Platform.OS === 'web' ? ({ children }) => <OpenOnly>{children}</OpenOnly> : undefined}
      // Am Laptop steht das Menü links (side-nav.tsx).
      tabBar={(props) => (wide ? null : <TabBar {...props} />)}
      // Auf dem iPhone springt ein Tipp auf die Leiste zur Seite, statt zu gleiten, wie in anderen iPhone-Apps. Dort blättert auch eine
      // eigene Ansicht (src/ui/scroll-pager.tsx): Der Umblätterer aus dem Paket verlor beim Gleiten manchmal eine Seite (Issue #149) und
      // blieb beim ersten Wischen oft zwischen zwei Seiten hängen (Issue #161).
      screenOptions={{ swipeEnabled: Platform.OS !== 'web' || touchWeb, animationEnabled: Platform.OS !== 'ios',
        lazy: true, lazyPreloadDistance: 1, sceneStyle: { backgroundColor: c.paper } }}>
      <TopTabs.Screen name="index" options={{ title: 'Lesen' }} />
      <TopTabs.Screen name="words" options={{ title: 'Wörter', lazy: ahead < 1 }} />
      <TopTabs.Screen name="schreiben" options={{ title: 'Schreiben', lazy: ahead < 2 }} />
      <TopTabs.Screen name="me" options={{ title: 'Ich', lazy: ahead < 3 }} />
    </TopTabs>
  );
}

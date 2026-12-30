import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Appearance, PixelRatio, Platform, View } from 'react-native';
import { prepareVoice } from '@/lib/speech';
import { getState, useApp } from '@/lib/store';
import { ErrorScreen } from '@/ui/error-screen';
import { FeedbackTab } from '@/ui/feedback-tab';
import { useFontsReady } from '@/ui/fonts';
import { IconButton } from '@/ui/kit';
import { useLayout } from '@/ui/layout';
import { useReminderSync } from '@/ui/reminder';
import { SideNav } from '@/ui/side-nav';
import { font, maxContentWidth, maxWideWidth, useTheme } from '@/ui/theme';

/** Großer Zurück-Knopf (48 dp); ohne Verlauf geht es zur Startseite. */
function BackButton() {
  const { c } = useTheme();
  return <IconButton icon="arrow-left" label="Zurück" color={c.ink} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />;
}

SplashScreen.preventAutoHideAsync().catch(() => {});

/**
 * Die Symbole laden auf dem Handy vor dem ersten Bild mit, sonst rücken Texte neben ihnen beim Start zur Seite und brechen neu um
 * (Issue #134). Der Browser zeigt die Seite schon ohne sie, dort wären 1,3 MB eine spürbare Wartezeit.
 */
const ICON_FONT = Platform.OS === 'web' ? {} : MaterialCommunityIcons.font;

/** Ohne Menü, auch am Laptop: Einstieg und Einführung sollen ungestört bleiben. */
const CALM = ['/onboarding', '/tour'];
/** Reine Lese- und Formularseiten bleiben auch am Laptop eine schmale Spalte. */
const NARROW = [...CALM, '/review', '/verlauf', '/feedback'];

/**
 * Titel in der Kopfzeile: eine Zeile, wächst darum höchstens auf das 1,3-Fache, sonst fehlte bei „Schreiben 12/20“ die Zahl. Android
 * vergrößert ihn von selbst, das iPhone nie.
 */
const titleSize = () => Math.round(20 * (Platform.OS === 'android' ? Math.min(1, 1.3 / PixelRatio.getFontScale()) : 1));

/** Fängt Fehler aller Bildschirme ab: freundliche Seite mit „Nochmal versuchen“ statt Absturz (Issue #97). */
export const ErrorBoundary = ErrorScreen;

export default function RootLayout() {
  const { c, dark } = useTheme();
  const { wide } = useLayout();
  const path = usePathname();
  const loaded = useFontsReady({
    'Figtree-400': require('../../assets/fonts/Figtree-400.ttf'),
    'Figtree-600': require('../../assets/fonts/Figtree-600.ttf'),
    'Figtree-700': require('../../assets/fonts/Figtree-700.ttf'),
    'Figtree-800': require('../../assets/fonts/Figtree-800.ttf'),
    'NotoSerifSC-500': require('../../assets/fonts/NotoSerifSC-500.ttf'),
    'NotoSerifSC-700': require('../../assets/fonts/NotoSerifSC-700.ttf'),
    ...ICON_FONT,
  });

  useEffect(() => { prepareVoice(); }, []);
  // Hell/Dunkel aus „Ich“ auch für Teile, die Android selbst zeichnet (Schalter, Dialoge, Navigationsleiste).
  // Im Browser gibt es setColorScheme nicht, dort reicht useTheme.
  const appearance = useApp((s) => s.settings.appearance);
  useEffect(() => {
    if (typeof Appearance.setColorScheme === 'function') Appearance.setColorScheme(appearance === 'system' ? 'unspecified' : appearance);
  }, [appearance]);
  useReminderSync();
  useEffect(() => {
    if (!loaded) return;
    if (getState().settings.level == null) router.replace('/onboarding');
    SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);

  if (!loaded) return null;

  return (
    // Tablet: eine mittige Spalte (maxContentWidth) samt Kopfzeile und Tab-Leiste. Laptop: Menü links, Platz für zwei Spalten.
    <View style={{ flex: 1, backgroundColor: c.paper, flexDirection: 'row' }}>
      {wide && !CALM.includes(path) && <SideNav />}
      <View key="main" style={{ flex: 1, minWidth: 0, alignItems: 'center' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: wide && !NARROW.includes(path) ? maxWideWidth : maxContentWidth }}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <Stack screenOptions={{
          headerStyle: { backgroundColor: c.paper }, headerTintColor: c.ink, headerShadowVisible: false,
          headerTitleStyle: { fontFamily: font[700], fontSize: titleSize() }, headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: c.paper }, animation: 'slide_from_right',
          // Auf dem iPhone entscheidet der oberste Bildschirm über Uhr und Akku, <StatusBar> gilt dort nicht. Ohne Angabe nimmt er mal die
          // Farbe der App, mal die des Systems, und die Uhr stand schwarz auf Dunkel (Issue #157).
          statusBarStyle: Platform.OS === 'ios' ? (dark ? 'light' : 'dark') : undefined,
          headerLeft: () => <BackButton />,
        }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }} />
          <Stack.Screen name="tour" options={{ headerShown: false, animation: 'fade' }} />
          <Stack.Screen name="lesson/[id]" options={{ title: 'Lesen' }} />
          <Stack.Screen name="speak/[id]" options={{ title: 'Nachsprechen' }} />
          <Stack.Screen name="review" options={{ title: 'Wiederholen' }} />
          <Stack.Screen name="write" options={{ title: 'Schreiben', gestureEnabled: false }} />
          <Stack.Screen name="feedback" options={{ title: 'Feedback' }} />
          <Stack.Screen name="verlauf" options={{ title: 'Verlauf' }} />
          <Stack.Screen name="lizenzen" options={{ title: 'Quellen und Lizenzen' }} />
        </Stack>
        <FeedbackTab />
      </View>
      </View>
    </View>
  );
}

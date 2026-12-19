import { useFonts } from 'expo-font';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Appearance, View } from 'react-native';
import { prepareVoice } from '@/lib/speech';
import { getState, useApp } from '@/lib/store';
import { ErrorScreen } from '@/ui/error-screen';
import { FeedbackTab } from '@/ui/feedback-tab';
import { IconButton } from '@/ui/kit';
import { useReminderSync } from '@/ui/reminder';
import { font, maxContentWidth, useTheme } from '@/ui/theme';

/** Großer Zurück-Knopf (48 dp); ohne Verlauf geht es zur Startseite. */
function BackButton() {
  const { c } = useTheme();
  return <IconButton icon="arrow-left" label="Zurück" color={c.ink} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />;
}

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Fängt Fehler aller Bildschirme ab: freundliche Seite mit „Nochmal versuchen“ statt Absturz (Issue #97). */
export const ErrorBoundary = ErrorScreen;

export default function RootLayout() {
  const { c, dark } = useTheme();
  const [loaded] = useFonts({
    'Figtree-400': require('../../assets/fonts/Figtree-400.ttf'),
    'Figtree-600': require('../../assets/fonts/Figtree-600.ttf'),
    'Figtree-700': require('../../assets/fonts/Figtree-700.ttf'),
    'Figtree-800': require('../../assets/fonts/Figtree-800.ttf'),
    'NotoSerifSC-500': require('../../assets/fonts/NotoSerifSC-500.ttf'),
    'NotoSerifSC-700': require('../../assets/fonts/NotoSerifSC-700.ttf'),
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
    // Auf breiten Bildschirmen eine mittige Spalte (maxContentWidth), Kopfzeile und Tab-Leiste eingeschlossen.
    <View style={{ flex: 1, backgroundColor: c.paper, alignItems: 'center' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: maxContentWidth }}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <Stack screenOptions={{
          headerStyle: { backgroundColor: c.paper }, headerTintColor: c.ink, headerShadowVisible: false,
          headerTitleStyle: { fontFamily: font[700], fontSize: 20 }, headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: c.paper }, animation: 'slide_from_right',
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
        </Stack>
        <FeedbackTab />
      </View>
    </View>
  );
}

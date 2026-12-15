import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { prepareVoice } from '@/lib/speech';
import { getState } from '@/lib/store';
import { useTheme } from '@/ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const { c, dark } = useTheme();

  useEffect(() => {
    prepareVoice();
    if (getState().settings.level == null) router.replace('/onboarding');
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  return (
    <>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack screenOptions={{
        headerStyle: { backgroundColor: c.paper }, headerTintColor: c.ink, headerShadowVisible: false,
        headerTitleStyle: { fontWeight: '700' }, contentStyle: { backgroundColor: c.paper },
      }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="lesson/[id]" options={{ title: 'Lesen' }} />
        <Stack.Screen name="speak/[id]" options={{ title: 'Nachsprechen' }} />
        <Stack.Screen name="review" options={{ title: 'Wiederholen' }} />
      </Stack>
    </>
  );
}

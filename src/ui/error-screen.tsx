// Freundliche Fehlerseite statt weißem Bildschirm (Expo Router ErrorBoundary, Issue #97).
// Der Fortschritt liegt im Gerätespeicher und geht dabei nicht verloren. Weitergegeben wird nur, wenn die Person
// selbst „Fehler weitergeben“ antippt (Teilen-Menü), nichts automatisch.
import { router, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as Updates from 'expo-updates';
import { useEffect } from 'react';
import { Platform, Share, View } from 'react-native';
import { errorReport } from '@/lib/feedback';
import { Button, EmptyState, Screen } from '@/ui/kit';

export function ErrorScreen({ error, retry }: ErrorBoundaryProps) {
  // Fehler schon beim Start: Startbild sonst ewig sichtbar.
  useEffect(() => { SplashScreen.hideAsync().catch(() => {}); }, []);
  return (
    <Screen edges={['top', 'bottom', 'left', 'right']}>
      <View style={{ gap: 12, paddingTop: 48 }}>
        <EmptyState icon="tools" title="Hier hakt etwas" text="Dein Fortschritt ist gespeichert. Es geht auf der Startseite weiter." />
        {/* Der Fehler sitzt im Wurzel-Layout: Neu aufbauen startet die Navigation ohnehin neu, also bewusst zur Startseite. */}
        <Button title="Neu starten" icon="refresh" onPress={() => { router.replace('/'); void retry(); }} />
        <Button kind="secondary" title="Fehler weitergeben" icon="share-variant"
          onPress={() => { Share.share({ message: errorReport(error, {
            platform: Platform.OS, version: Updates.runtimeVersion ?? 'dev', date: new Date().toISOString(),
          }) }).catch(() => {}); }} />
      </View>
    </Screen>
  );
}

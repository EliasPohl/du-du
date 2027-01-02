// Feedback geben: schreiben oder diktieren, dann selbst senden (Teilen oder GitHub-Issue).
// Nichts wird automatisch übertragen, es gibt keinen Schlüssel im Client (Issue #44).
import { useLocalSearchParams } from 'expo-router';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import * as Updates from 'expo-updates';
import { useEffect, useRef, useState } from 'react';
import { Linking, Platform, Share, TextInput, View } from 'react-native';
import { deviceHint, feedbackMessage, issueUrl, joinDictation, type FeedbackContext } from '@/lib/feedback';
import { hasRecognizer } from '@/lib/recognizer';
import { Announce, Button, Icon, PressableScale, Screen, T } from '@/ui/kit';
import { font, radius, touch, useTheme } from '@/ui/theme';

// Im Browser keinen dunklen Fokusrahmen um das Textfeld (die Fläche zeigt das Feld schon).
const WEB_NO_OUTLINE = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null;

function context(screen: string | undefined): FeedbackContext {
  const ua = Platform.OS === 'web' && typeof navigator !== 'undefined' ? navigator.userAgent : undefined;
  const hint = deviceHint(ua);
  return {
    screen,
    platform: hint ? `${Platform.OS} (${hint})` : Platform.OS,
    version: Updates.runtimeVersion ?? 'dev',
    date: new Date().toISOString(),
  };
}

export default function Feedback() {
  const { c } = useTheme();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const base = useRef('');

  useEffect(() => () => { ExpoSpeechRecognitionModule.abort(); }, []);

  useSpeechRecognitionEvent('result', (e) => {
    const heard = e.results[0]?.transcript ?? '';
    const next = joinDictation(base.current, heard);
    setText(next);
    if (e.isFinal) base.current = next;
  });
  useSpeechRecognitionEvent('end', () => setListening(false));
  useSpeechRecognitionEvent('error', (e) => {
    setListening(false);
    if (e.error === 'not-allowed') setNote('Bitte erlaube das Mikrofon. Du kannst auch die Diktier-Taste der Tastatur nutzen.');
    else if (e.error !== 'aborted' && e.error !== 'no-speech') setNote('Diktieren hat nicht geklappt. Nutze die Diktier-Taste der Tastatur oder schreib einfach.');
  });

  const toggleMic = async () => {
    setNote(null);
    if (listening) { ExpoSpeechRecognitionModule.stop(); return; }
    if (!hasRecognizer()) {
      setNote('Dieses Gerät kann hier nicht diktieren. Tippe ins Feld und nutze das Mikrofon der Tastatur.');
      return;
    }
    const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!perm.granted) { setNote('Ohne Mikrofon geht Diktieren nicht. Du kannst auch schreiben.'); return; }
    base.current = text;
    setListening(true);
    ExpoSpeechRecognitionModule.start({ lang: 'de-DE', interimResults: true, continuous: true, maxAlternatives: 1 });
  };

  const ready = text.trim().length > 0;

  const share = async () => {
    if (listening) ExpoSpeechRecognitionModule.stop();
    const message = feedbackMessage(text, context(from));
    // Im Browser ohne Teilen-Menü (z. B. am Rechner) wird der Text kopiert.
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && !navigator.share) {
      try { await navigator.clipboard.writeText(message); setNote('Text kopiert. Füge ihn in eine Nachricht ein.'); }
      catch { setNote('Teilen geht hier nicht. Nutze „Direkt ins Projekt“.'); }
      return;
    }
    try { await Share.share({ message }); } catch { /* abgebrochen */ }
  };

  const issue = () => {
    if (listening) ExpoSpeechRecognitionModule.stop();
    void Linking.openURL(issueUrl(text, context(from)));
  };

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <T color={c.soft}>Was gefällt dir, was nicht? Schreib es auf oder tippe aufs Mikrofon und sprich.</T>
      <View style={{ backgroundColor: c.card, borderRadius: radius.l, padding: 6 }}>
        <TextInput
          value={text} onChangeText={(t) => { setText(t); base.current = t; }}
          multiline placeholder="Zum Beispiel: Der Knopf zum Vorlesen ist schwer zu finden."
          placeholderTextColor={c.soft} accessibilityLabel="Dein Feedback" testID="feedback-text"
          style={[{ minHeight: 180, padding: 14, fontSize: 18, lineHeight: 26, color: c.ink, fontFamily: font[400], textAlignVertical: 'top' }, WEB_NO_OUTLINE]} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8 }}>
          <PressableScale onPress={toggleMic} label={listening ? 'Diktat beenden' : 'Feedback diktieren'} testID="feedback-mic"
            style={{ width: touch.main, height: touch.main, borderRadius: touch.main / 2, alignItems: 'center', justifyContent: 'center',
              backgroundColor: listening ? c.redFill : c.redBg }}>
            <Icon name={listening ? 'stop' : 'microphone'} size={28} color={listening ? c.onRed : c.red} />
          </PressableScale>
          <T variant="small" color={c.soft} style={{ flex: 1 }}>{listening ? 'Ich höre zu … tippe zum Beenden.' : 'Diktieren auf Deutsch'}</T>
        </View>
      </View>
      {note && <T variant="small" color={c.gold}>{note}</T>}
      <Announce text={note ?? ''} />
      <View style={{ gap: 12 }}>
        <Button title="Per Nachricht senden" icon="send" onPress={share} disabled={!ready} testID="feedback-share" />
        <Button title="Direkt ins Projekt (GitHub)" icon="github" kind="secondary" onPress={issue} disabled={!ready} testID="feedback-issue" />
      </View>
      <T variant="small" color={c.soft}>
        „Per Nachricht“ öffnet WhatsApp, iMessage oder Mail. „Direkt ins Projekt“ öffnet GitHub mit deinem Text, dort brauchst du ein kostenloses Konto. Mitgeschickt werden nur dein Text, der Bildschirm und die Version.
      </T>
    </Screen>
  );
}

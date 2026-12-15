import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { textById } from '@/lib/data';
import { feedback, scoreAttempt, type Score, type SyllableStatus } from '@/lib/scoring';
import { speak, stopSpeaking } from '@/lib/speech';
import { actions, useApp } from '@/lib/store';
import { isWord } from '@/lib/types';
import { Button, Card, Row, T, tap } from '@/ui/kit';
import { useTheme } from '@/ui/theme';

type Phase = 'idle' | 'listening' | 'result' | 'quiz' | 'done';

export default function Speak() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const text = textById(id)!;
  const { c, hz } = useTheme();
  const slowRate = useApp((s) => s.settings.slowRate);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<Phase>('idle');
  const [score, setScore] = useState<Score | null>(null);
  const [heard, setHeard] = useState('');
  const [recording, setRecording] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const player = useRef<AudioPlayer | null>(null);
  const transcript = useRef('');

  const sentence = text.sentences[i];
  const plain = sentence.words.map((w) => w.w).join('');
  const colors: Record<SyllableStatus, string> = { ok: c.jade, tone: c.gold, wrong: c.red, missing: c.soft };

  useEffect(() => () => { stopSpeaking(); player.current?.remove(); ExpoSpeechRecognitionModule.abort(); }, []);

  useSpeechRecognitionEvent('result', (e) => { transcript.current = e.results[0]?.transcript ?? ''; setHeard(transcript.current); });
  useSpeechRecognitionEvent('audioend', (e) => { if (e.uri) setRecording(e.uri); });
  useSpeechRecognitionEvent('error', (e) => {
    if (e.error === 'no-speech' || e.error === 'speech-timeout') setError('Ich habe nichts gehört. Halte den Knopf gedrückt und sprich dabei.');
    else if (e.error === 'not-allowed') setError('Bitte erlaube den Zugriff aufs Mikrofon in den Einstellungen.');
    else if (e.error === 'language-not-supported') setError('Die Spracherkennung für Chinesisch fehlt. Installiere sie in den Google-Einstellungen unter „Spracheingabe“.');
    else if (e.error !== 'aborted') setError('Die Spracherkennung hat nicht geklappt. Versuch es noch einmal.');
    setPhase('idle');
  });
  useSpeechRecognitionEvent('end', () => {
    if (!transcript.current) { setPhase((p) => (p === 'listening' ? 'idle' : p)); return; }
    const s = scoreAttempt(sentence, transcript.current);
    setScore(s);
    actions.recordSpeech(`${text.id}:${i}`, s.percent);
    setPhase('result');
  });

  const start = async () => {
    stopSpeaking();
    setError(null); setScore(null); setHeard(''); setRecording(null); transcript.current = '';
    const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!perm.granted) { setError('Ohne Mikrofon kann ich nicht zuhören. Bitte in den Einstellungen erlauben.'); return; }
    setPhase('listening');
    ExpoSpeechRecognitionModule.start({
      lang: 'zh-CN', interimResults: true, maxAlternatives: 1,
      contextualStrings: [plain],
      recordingOptions: { persist: true },
    });
  };
  const stop = () => { if (phase === 'listening') ExpoSpeechRecognitionModule.stop(); };

  const playMine = () => {
    if (!recording) return;
    player.current?.remove();
    player.current = createAudioPlayer(recording);
    player.current.play();
  };

  const next = () => {
    tap();
    setScore(null); setHeard(''); setRecording(null); setError(null);
    if (i + 1 < text.sentences.length) { setI(i + 1); setPhase('idle'); return; }
    setPhase(text.questions.length ? 'quiz' : 'done');
    if (!text.questions.length) actions.finishText(text.id);
  };

  if (phase === 'quiz' || phase === 'done') {
    const question = text.questions[q];
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }} edges={['bottom', 'left', 'right']}>
        <Stack.Screen options={{ title: phase === 'done' ? 'Geschafft' : 'Verstehen' }} />
        <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }}>
          {phase === 'done' ? (
            <>
              <T size={64} center>🎉</T>
              <T size={28} weight="800" center>Lektion geschafft!</T>
              <T size={17} color={c.soft} center>Die neuen Wörter warten jetzt in der Wiederholung.</T>
              <Button title="Zur Startseite" onPress={() => router.dismissAll()} />
            </>
          ) : (
            <>
              <T size={15} color={c.soft}>Frage {q + 1} von {text.questions.length}</T>
              <T size={22} weight="700">{question.q}</T>
              {question.options.map((o, k) => {
                const right = picked !== null && k === question.answer;
                const wrong = picked === k && k !== question.answer;
                return (
                  <Card key={k} onPress={() => picked === null && setPicked(k)}
                    style={{ borderWidth: 2, borderColor: right ? c.jade : wrong ? c.red : c.line,
                      backgroundColor: right ? c.jadeBg : wrong ? c.redBg : c.card }}>
                    <T size={18}>{o}</T>
                  </Card>
                );
              })}
              {picked !== null && (
                <Button title={q + 1 < text.questions.length ? 'Nächste Frage' : 'Fertig'} onPress={() => {
                  setPicked(null);
                  if (q + 1 < text.questions.length) setQ(q + 1);
                  else { actions.finishText(text.id); setPhase('done'); }
                }} />
              )}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  const fb = score ? feedback(score) : null;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }} edges={['bottom', 'left', 'right']}>
      <Stack.Screen options={{ title: `Nachsprechen ${i + 1}/${text.sentences.length}` }} />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 18, paddingBottom: 40 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
          {sentence.words.map((t, j) => isWord(t) ? (
            <View key={j} style={{ alignItems: 'center', paddingHorizontal: 2 }}>
              <Text style={{ fontSize: 14, color: c.soft }}>{t.p.replace(/ /g, '')}</Text>
              <Text style={{ fontSize: hz(32), color: c.ink }}>{t.w}</Text>
            </View>
          ) : <Text key={j} style={{ fontSize: hz(32), color: c.ink, alignSelf: 'flex-end' }}>{t.w}</Text>)}
        </View>
        <T size={16} color={c.soft} center>{sentence.de}</T>
        <Row style={{ justifyContent: 'center' }}>
          <Button title="▶ Anhören" kind="secondary" onPress={() => speak(plain, { rate: 0.95 })} />
          <Button title="🐢 Langsam" kind="secondary" onPress={() => speak(plain, { rate: slowRate })} />
        </Row>

        <Pressable onPressIn={start} onPressOut={stop} accessibilityLabel="Gedrückt halten und sprechen"
          style={{ alignSelf: 'center', width: 132, height: 132, borderRadius: 66, alignItems: 'center', justifyContent: 'center',
            backgroundColor: phase === 'listening' ? c.red : c.redBg, borderWidth: 3, borderColor: c.red }}>
          <Text style={{ fontSize: 48 }}>🎤</Text>
        </Pressable>
        <T size={16} color={c.soft} center>
          {phase === 'listening' ? (heard || 'Ich höre zu …') : 'Gedrückt halten und sprechen'}
        </T>
        {error && <Card style={{ backgroundColor: c.goldBg }}><T size={16}>{error}</T></Card>}

        {score && fb && (
          <Card style={{ gap: 12 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T size={24} weight="800">{fb.title}</T>
              <T size={24} weight="800" color={c.red}>{score.percent} %</T>
            </Row>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {score.syllables.map((s, k) => (
                <View key={k} style={{ alignItems: 'center', minWidth: 40 }}>
                  <Text style={{ fontSize: hz(28), color: colors[s.status], fontWeight: '700' }}>{s.char}</Text>
                  <Text style={{ fontSize: 13, color: colors[s.status] }}>{s.status === 'tone' ? `${s.heard}→${s.expected}` : s.expected}</Text>
                </View>
              ))}
            </View>
            <T size={16} color={c.soft}>{fb.hint}</T>
            <T size={13} color={c.soft}>Grün = richtig · Gold = Ton prüfen · Rot = andere Silbe · Grau = nicht gehört</T>
            <Row>
              <Button title="Mich anhören" kind="secondary" style={{ flex: 1 }} disabled={!recording} onPress={playMine} />
              <Button title="Original" kind="secondary" style={{ flex: 1 }} onPress={() => speak(plain, { rate: slowRate })} />
            </Row>
          </Card>
        )}
        <Button title={i + 1 < text.sentences.length ? 'Nächster Satz' : 'Weiter'} kind={score ? 'primary' : 'secondary'} onPress={next} />
      </ScrollView>
    </SafeAreaView>
  );
}

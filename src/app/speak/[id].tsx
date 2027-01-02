import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useEffect, useRef, useState } from 'react';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { sealChar, textById, TEXTS } from '@/lib/data';
import { feedback, scoreAttempt, type Score, type SyllableStatus } from '@/lib/scoring';
import { canHearMyself, discardRecording, RECORDING_FILE, roomToRecord, startRecording, stopRecording, tidyRecordings } from '@/lib/mic-recorder';
import { joinPinyin } from '@/lib/pinyin';
import { unspokenSentences } from '@/lib/progress';
import { hasRecognizer } from '@/lib/recognizer';
import { speakSentence, stopSpeaking } from '@/lib/speech';
import { actions, getState, useApp } from '@/lib/store';
import { groupTokens, mixQuestion, wordsToReview } from '@/lib/textbank';
import { isWord, type ReadingText } from '@/lib/types';
import { goBack } from '@/ui/back';
import { Announce, Appear, Button, Card, Columns, EmptyState, Icon, PressableScale, ProgressBar, Row, spoken, SpokenStop, Stamp, success, T, useFromTop } from '@/ui/kit';
import { useKeepAwakeWhile } from '@/ui/keep-awake';
import { hasMouse, MAX_SCALE, useLayout, useShortcuts } from '@/ui/layout';
import { useSoundCut } from '@/ui/sound-cut';
import { useStudyTime } from '@/ui/study-time';
import { font, maxContentWidth, useTheme, zh } from '@/ui/theme';

/** Quiz und Abschluss bleiben auch am Laptop eine schmale Spalte. */
const column = { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center' } as const;

/** Befund je Zeichen für TalkBack; sichtbar sagen es Farbe und Prozentzahl. */
const SPOKEN: Record<SyllableStatus, string> = { ok: 'richtig', tone: 'Ton prüfen', wrong: 'andere Silbe', missing: 'nicht gehört' };

const NOTHING_HEARD = 'Ich habe nichts gehört. Tippe auf das Mikrofon und sprich den Satz.';
const AGAIN = 'Die Spracherkennung hat nicht geklappt. Versuch es noch einmal.';
const BROWSER_SILENT = 'Die Spracherkennung dieses Browsers antwortet nicht. Prüfe die Internetverbindung oder öffne Dúdu in Google Chrome.';
/** Das iPhone hört nur zu, wenn die Diktierfunktion eingeschaltet ist. */
const IPHONE_OFF = 'Die Spracherkennung ist gerade nicht verfügbar. Prüfe die Internetverbindung und schalte in den Einstellungen unter „Allgemein“ und „Tastatur“ die Diktierfunktion ein.';

/** Hinweise, wenn das Zuhören nicht klappt. Browser, iPhone und Android haben Erlaubnis und Spracherkennung an verschiedenen Stellen. */
const HELP = Platform.OS === 'web' ? {
  blocked: 'Das Mikrofon ist gesperrt. Klick links neben der Internetadresse auf das Symbol, erlaube das Mikrofon und versuch es noch einmal.',
  noMic: 'Ich finde kein Mikrofon. Ist eins angeschlossen und eingeschaltet?',
  network: BROWSER_SILENT, service: BROWSER_SILENT,
  missing: 'Dieser Browser kann leider nicht zuhören. Öffne Dúdu in Google Chrome, dann geht das Nachsprechen.',
} : Platform.OS === 'ios' ? {
  blocked: 'Bitte erlaube dieser App in den Einstellungen das Mikrofon und die Spracherkennung.',
  noMic: AGAIN, network: AGAIN, service: IPHONE_OFF, missing: IPHONE_OFF,
} : {
  blocked: 'Bitte erlaube den Zugriff aufs Mikrofon in den Einstellungen.',
  noMic: AGAIN, network: AGAIN, service: AGAIN,
  missing: 'Die Spracherkennung für Chinesisch fehlt. Installiere sie in den Google-Einstellungen unter „Spracheingabe“.',
};

type Phase = 'idle' | 'listening' | 'result' | 'missing' | 'quiz' | 'done';

export default function SpeakScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const text = textById(id);
  if (!text) return <EmptyState icon="book-off-outline" title="Geschichte nicht gefunden" text="Wähle auf der Startseite eine andere." action={{ title: 'Zur Startseite', onPress: () => router.replace('/') }} />;
  return <Speak text={text} />;
}

function Speak({ text }: { text: ReadingText }) {
  const { c, hz } = useTheme();
  const slowRate = useApp((s) => s.settings.slowRate);
  const bestScores = useApp((s) => s.progress.bestScores);
  // Ohne Spracherkennung auf dem Gerät kann niemand nachsprechen: dann reicht das Lesen für das Siegel.
  const [canListen] = useState(hasRecognizer);
  const missing = canListen ? unspokenSentences(text.id, text.sentences.length, bestScores) : [];
  // Schon angefangen: beim ersten Satz weitermachen, der noch fehlt.
  const [i, setI] = useState(() => (canListen ? unspokenSentences(text.id, text.sentences.length, getState().progress.bestScores)[0] : 0) ?? 0);
  /** Nachholen: nur noch die fehlenden Sätze, nicht alles bis zum Ende. */
  const [filling, setFilling] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [score, setScore] = useState<Score | null>(null);
  const [heard, setHeard] = useState('');
  const [recording, setRecording] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState(0);
  const scroller = useFromTop(phase === 'missing' || phase === 'quiz' || phase === 'done' ? `${phase}|${q}` : i);
  const [picked, setPicked] = useState<number | null>(null);
  const [added, setAdded] = useState(0);
  const player = useRef<AudioPlayer | null>(null);
  const transcript = useRef('');
  /** Satz, für den gerade zugehört wird; null = Ergebnis verwerfen (abgebrochen oder weitergeblättert). */
  const listeningTo = useRef<number | null>(null);
  /** Zählt Versuche: Bis der Browser das Mikrofon freigibt, kann man schon weitergeblättert haben. */
  const attempt = useRef(0);
  const { wide } = useLayout();
  useStudyTime();
  useKeepAwakeWhile(phase === 'listening', 'zuhoeren');

  const pulse = useSharedValue(0);
  useEffect(() => {
    if (phase === 'listening') pulse.set(withRepeat(withTiming(1, { duration: 1100 }), -1, false));
    else { cancelAnimation(pulse); pulse.set(0); }
  }, [phase, pulse]);
  const ring = useAnimatedStyle(() => ({ opacity: 0.5 * (1 - pulse.value), transform: [{ scale: 1 + pulse.value * 0.45 }] }));

  const sentence = text.sentences[i];
  const plain = sentence.words.map((w) => w.w).join('');
  const aloud = spoken(plain, sentence.words.filter(isWord).map((w) => joinPinyin(w.p)).join(' '));
  const colors: Record<SyllableStatus, string> = { ok: c.jade, tone: c.gold, wrong: c.red, missing: c.soft };

  useEffect(() => { tidyRecordings(); }, []);

  useSpeechRecognitionEvent('result', (e) => { if (listeningTo.current === null) return; transcript.current = e.results[0]?.transcript ?? ''; setHeard(transcript.current); });
  useSpeechRecognitionEvent('audioend', (e) => { if (e.uri) setRecording(e.uri); });
  useSpeechRecognitionEvent('error', (e) => {
    if (listeningTo.current === null) return;
    listeningTo.current = null;
    discardRecording();
    if (e.error === 'no-speech' || e.error === 'speech-timeout') setError(NOTHING_HEARD);
    else if (e.error === 'not-allowed') setError(HELP.blocked);
    else if (e.error === 'audio-capture') setError(HELP.noMic);
    else if (e.error === 'network') setError(HELP.network);
    else if (e.error === 'service-not-allowed') setError(HELP.service);
    else if (e.error === 'language-not-supported') setError(HELP.missing);
    else if (e.error !== 'aborted') setError(AGAIN);
    setPhase('idle');
  });
  useSpeechRecognitionEvent('end', () => {
    const at = listeningTo.current;
    listeningTo.current = null;
    if (at === null) return;
    const mine = attempt.current;
    void stopRecording().then((uri) => { if (uri && mine === attempt.current) setRecording(uri); });
    // Der Browser meldet es nicht von selbst, wenn jemand nichts gesagt und das Zuhören beendet hat.
    if (!transcript.current) { setError(NOTHING_HEARD); setPhase((p) => (p === 'listening' ? 'idle' : p)); return; }
    const s = scoreAttempt(text.sentences[at], transcript.current);
    setScore(s);
    actions.recordSpeech(`${text.id}:${at}`, s.percent);
    setPhase('result');
  });

  const start = async () => {
    if (!canListen) { setError(HELP.missing); return; }
    const mine = ++attempt.current;
    stopSpeaking();
    stopMine();
    setError(null); setScore(null); setHeard(''); setRecording(null); transcript.current = '';
    const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!perm.granted) { setError('Ohne Mikrofon kann ich nicht zuhören. Bitte in den Einstellungen erlauben.'); return; }
    await startRecording();
    if (mine !== attempt.current) return;
    listeningTo.current = i;
    setPhase('listening');
    ExpoSpeechRecognitionModule.start({
      lang: 'zh-CN', interimResults: true, maxAlternatives: 1,
      contextualStrings: [plain],
      recordingOptions: { persist: roomToRecord(), outputFileName: RECORDING_FILE },
    });
  };
  const stop = () => { if (phase === 'listening') ExpoSpeechRecognitionModule.stop(); };
  const toggleMic = () => (phase === 'listening' ? stop() : start());

  const stopMine = () => { player.current?.remove(); player.current = null; };
  /** Hört nicht weiter zu und verwirft, was bis hier kam. */
  const stopListening = () => {
    attempt.current++;
    discardRecording();
    if (listeningTo.current !== null) { listeningTo.current = null; ExpoSpeechRecognitionModule.abort(); }
  };
  // Wer die App verlässt, dem hört sie auch nicht weiter zu.
  useSoundCut((left) => { stopMine(); if (left || phase === 'listening') stopListening(); if (phase === 'listening') setPhase('idle'); });
  /** Vorbild und eigene Aufnahme nie gleichzeitig. */
  const playModel = (slow: boolean) => { stopMine(); speakSentence(text.id, i, plain, { slow, slowRate }); };
  const playMine = () => {
    if (!recording) return;
    stopSpeaking();
    stopMine();
    player.current = createAudioPlayer(recording);
    player.current.play();
  };

  /** Vor jedem Satzwechsel: Aufnahme verwerfen, Ton aus, Anzeige leeren. */
  const leaveSentence = () => {
    stopListening();
    transcript.current = '';
    stopSpeaking();
    stopMine();
    setScore(null); setHeard(''); setRecording(null); setError(null);
  };
  const prev = () => {
    leaveSentence();
    setI(Math.max(0, i - 1)); setPhase('idle');
  };
  const next = () => {
    leaveSentence();
    const later = filling ? missing.find((m) => m > i) : undefined;
    if (later !== undefined) { setI(later); setPhase('idle'); return; }
    if (!filling && i + 1 < text.sentences.length) { setI(i + 1); setPhase('idle'); return; }
    if (missing.length) { setPhase('missing'); return; }
    setPhase(text.questions.length ? 'quiz' : 'done');
    if (!text.questions.length) { setAdded(actions.finishText(text.id, wordsToReview(text))); void success(); }
  };

  const toMissing = () => { setFilling(true); setI(missing[0] ?? 0); setPhase('idle'); };
  const question = mixQuestion(text.questions[q] ?? { q: '', options: [], answer: 0 }, `${text.id}|${q}`);
  const pick = (k: number) => { if (picked === null) { setPicked(k); if (k === question.answer) void success(); } };
  const onward = () => {
    setPicked(null);
    if (q + 1 < text.questions.length) setQ(q + 1);
    else { setAdded(actions.finishText(text.id, wordsToReview(text))); void success(); setPhase('done'); }
  };

  // Laptop: Leertaste startet und beendet die Aufnahme, Pfeile wechseln den Satz. Bei den Fragen wählen die Zahlen eine Antwort, und die
  // Leertaste führt weiter. Auf der Seite mit dem Siegel tut sie nichts: Wer einmal zu oft drückt, soll es trotzdem sehen.
  const quizKeys = picked === null ? Object.fromEntries(question.options.map((_, k) => [`${k + 1}`, () => pick(k)])) : { Space: onward };
  const speaking = phase === 'idle' || phase === 'listening' || phase === 'result';
  useShortcuts(speaking ? {
    Space: toggleMic, ArrowRight: next, ArrowLeft: i > 0 ? prev : undefined,
    a: phase === 'listening' ? undefined : () => playModel(false),
    l: phase === 'listening' ? undefined : () => playModel(true),
  } : phase === 'missing' ? { Space: toMissing } : phase === 'quiz' ? quizKeys : {});

  if (phase === 'missing') {
    const first = missing[0] ?? 0;
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }} edges={['bottom', 'left', 'right']}>
        <Stack.Screen options={{ title: 'Fast geschafft' }} />
        <ScrollView ref={scroller} contentContainerStyle={[{ padding: 20, gap: 14, paddingTop: 40 }, column]}>
          <View style={{ alignSelf: 'center' }}><Icon name="microphone-outline" size={56} color={c.red} /></View>
          <T variant="title" center>{missing.length === 1 ? 'Noch ein Satz fehlt' : `Noch ${missing.length} Sätze fehlen`}</T>
          <T center color={c.soft}>
            Das Siegel gibt es, wenn du jeden Satz einmal nachgesprochen hast. Wie gut, ist egal: Üben zählt.
          </T>
          <Button title={`Zu Satz ${first + 1}`} icon="microphone" style={{ marginTop: 12 }} onPress={toMissing} />
          <Button title="Später weitermachen" kind="secondary"
            onPress={goBack} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (phase === 'quiz' || phase === 'done') {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }} edges={['bottom', 'left', 'right']}>
        <Stack.Screen options={{ title: phase === 'done' ? 'Geschafft' : 'Verstehen' }} />
        <ScrollView ref={scroller} contentContainerStyle={[{ padding: 20, gap: 14 }, column]}>
          {phase === 'done' ? (
            <DoneView char={sealChar(text)} title={text.title.de} level={text.level} added={added} />
          ) : (
            <>
              <T variant="small" color={c.soft}>Frage {q + 1} von {text.questions.length}</T>
              <ProgressBar label={`Frage ${q + 1} von ${text.questions.length}`} value={(q + (picked !== null ? 1 : 0)) / text.questions.length} color={c.red} height={8} />
              <T variant="title">{question.q}</T>
              {question.options.map((o, k) => {
                const right = picked !== null && k === question.answer;
                const wrong = picked === k && k !== question.answer;
                return (
                  <Card key={k} label={right ? `${o}, richtig` : wrong ? `${o}, noch nicht richtig` : o} testID="quiz-option" onPress={() => pick(k)}
                    style={{ borderWidth: right || wrong ? 2 : 0, borderColor: right ? c.jade : c.gold, minHeight: 64, justifyContent: 'center',
                      backgroundColor: right ? c.jadeBg : wrong ? c.goldBg : c.card }}>
                    <Row>
                      <Icon name={right ? 'check-circle' : wrong ? 'close-circle-outline' : 'circle-outline'} size={26} color={right ? c.jade : wrong ? c.gold : c.soft} />
                      <T style={{ flex: 1 }}>{o}</T>
                    </Row>
                  </Card>
                );
              })}
              <Announce text={picked === null ? '' : picked === question.answer ? 'Richtig.' : `Noch nicht richtig. Richtig ist: ${question.options[question.answer]}`} />
              {picked !== null && (
                <Button title={q + 1 < text.questions.length ? 'Nächste Frage' : 'Fertig'} onPress={onward} />
              )}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  const fb = score ? feedback(score) : null;
  // Satz wechseln: am Laptop links unter dem Satz, damit es auch mit Ergebnis ohne Scrollen sichtbar bleibt.
  const steps = (
    <Row>
      {i > 0 && <Button title="Zurück" kind="secondary" onPress={prev} />}
      <Button title={(filling ? missing.some((m) => m > i) : i + 1 < text.sentences.length) ? (score ? 'Nächster Satz' : 'Satz überspringen') : 'Weiter zum Quiz'}
        kind={score ? 'primary' : 'secondary'} style={{ flex: 1 }} onPress={next} />
    </Row>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }} edges={['bottom', 'left', 'right']}>
      <Stack.Screen options={{ title: `Nachsprechen ${i + 1}/${text.sentences.length}` }} />
      <ScrollView ref={scroller} contentContainerStyle={{ padding: 20, gap: 18, paddingBottom: 40 }}>
        <ProgressBar label={`Satz ${i + 1} von ${text.sentences.length}`} value={(i + (score ? 1 : 0)) / text.sentences.length} color={c.red} height={8} />
        <Columns gap={18} left={<>
        <Card style={{ gap: 10, paddingVertical: 24 }}>
        {/* Die Vorlesefunktion liest den Satz am Stück: am Handy an einem eigenen Halt, im Browser als Namen der Gruppe. */}
        <View>
        {Platform.OS !== 'web' && <SpokenStop name={aloud} />}
        <View {...(Platform.OS === 'web' ? { accessible: true, role: 'group' as const, accessibilityLabel: aloud } : { 'aria-hidden': true })}
          style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
          {groupTokens(sentence.words).map((g, k) => (
          <View key={k} style={{ flexDirection: 'row' }}>
          {g.map((t, j) => isWord(t) ? (
            <View key={j} style={{ alignItems: 'center', paddingHorizontal: 2 }}>
              <Text maxFontSizeMultiplier={MAX_SCALE} style={{ fontSize: 15, color: c.soft, fontFamily: font[400] }}>{joinPinyin(t.p)}</Text>
              <Text maxFontSizeMultiplier={MAX_SCALE} style={{ fontSize: hz(32), lineHeight: hz(44), color: c.ink, fontFamily: zh[500] }}>{t.w}</Text>
            </View>
          ) : <Text key={j} maxFontSizeMultiplier={MAX_SCALE} style={{ fontSize: hz(32), lineHeight: hz(44), color: c.ink, alignSelf: 'flex-end', fontFamily: zh[500] }}>{t.w}</Text>)}
          </View>
          ))}
        </View>
        </View>
        <T color={c.soft} center>{sentence.de}</T>
        </Card>
        <Row>
          {/* Während der Aufnahme kein Vorlesen: sonst würde die App ihre eigene Stimme bewerten. */}
          <Button title="Anhören" icon="volume-high" kind="secondary" style={{ flex: 1 }} disabled={phase === 'listening'} onPress={() => playModel(false)} />
          <Button title="Langsam" icon="tortoise" kind="secondary" style={{ flex: 1 }} disabled={phase === 'listening'} onPress={() => playModel(true)} />
        </Row>
        {wide && hasMouse && <T variant="small" color={c.soft} center>Leertaste: sprechen. A: anhören. L: langsam. Pfeile: Satz wechseln.</T>}
        {wide && steps}
        </>} right={<>
        <View style={{ alignItems: 'center', justifyContent: 'center', height: 170 }}>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: 132, height: 132, borderRadius: 66, backgroundColor: c.redFill }, ring]} />
          <PressableScale onPress={toggleMic} label={phase === 'listening' ? 'Aufnahme beenden' : 'Antippen und sprechen'} testID="mic"
            style={{ width: 132, height: 132, borderRadius: 66, alignItems: 'center', justifyContent: 'center',
              backgroundColor: phase === 'listening' ? c.red2 : c.redFill, shadowColor: c.red, shadowOpacity: 0.35, shadowRadius: 18,
              shadowOffset: { width: 0, height: 8 }, elevation: 6 }}>
            <Icon name={phase === 'listening' ? 'stop' : 'microphone'} size={56} color={c.onRed} />
          </PressableScale>
        </View>
        <T variant="label" color={c.soft} center>
          {phase === 'listening' ? (heard || 'Ich höre zu … Tippe zum Beenden.') : hasMouse ? 'Anklicken und den Satz sprechen' : 'Antippen und den Satz sprechen'}
        </T>
        {error && (
          <Card style={{ backgroundColor: c.goldBg }}>
            <Row style={{ alignItems: 'flex-start' }}><Icon name="information-outline" color={c.gold} /><T style={{ flex: 1 }}>{error}</T></Row>
          </Card>
        )}

        {/* Während der Aufnahme bleibt es still: Sonst hört das Mikrofon die Ansage mit. */}
        <Announce text={phase === 'listening' ? '' : error ?? (score && fb ? spoken(fb.title, `${score.percent} Prozent`, fb.hint) : '')} />
        {score && fb && (
          <Appear duration={250}><Card style={{ gap: 12 }}>
            <Row apart>
              <T size={24} weight="800">{fb.title}</T>
              <T size={24} weight="800" color={c.red}>{score.percent} %</T>
            </Row>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {score.syllables.map((s, k) => (
                <View key={k} accessible role="img" aria-label={`${s.char}, ${s.percent} Prozent, ${SPOKEN[s.status]}`} testID="syllable"
                  style={{ alignItems: 'center', minWidth: 48 }}>
                  <Text maxFontSizeMultiplier={MAX_SCALE} style={{ fontSize: hz(28), lineHeight: hz(38), color: colors[s.status], fontFamily: zh[700] }}>{s.char}</Text>
                  <Text maxFontSizeMultiplier={MAX_SCALE} style={{ fontSize: 13, color: colors[s.status] }}>{s.status === 'tone' ? `${s.heard}→${s.expected}` : s.expected}</Text>
                  <T size={15} weight="700" color={colors[s.status]}>{s.percent} %</T>
                </View>
              ))}
            </View>
            <T size={16} color={c.soft}>{fb.hint}</T>
            <Row style={{ flexWrap: 'wrap' }}>
              {canHearMyself() && <Button title="Mich anhören" icon="account-voice" kind="secondary" style={{ flexGrow: 1 }} disabled={!recording} onPress={playMine} />}
              <Button title="Original" icon="volume-high" kind="secondary" style={{ flexGrow: 1 }} onPress={() => playModel(true)} />
            </Row>
          </Card></Appear>
        )}
        </>} />
        {!wide && steps}
      </ScrollView>
    </SafeAreaView>
  );
}

/** Abschluss: das Siegel des Textes wird auf das Papier gestempelt. */
function DoneView({ char, title, level, added }: { char: string; title: string; level: number; added: number }) {
  const { c } = useTheme();
  const read = useApp((st) => st.progress.readTexts);
  const atLevel = TEXTS.filter((t) => t.level === level);
  const got = atLevel.filter((t) => read.includes(t.id)).length;
  return (
    <View style={{ alignItems: 'center', gap: 14, paddingTop: 32 }}>
      <Stamp char={char} size={132} />
      <Appear delay={650} duration={400} style={{ alignItems: 'center', gap: 10, alignSelf: 'stretch' }}>
        <T variant="title" center style={{ marginTop: 12 }}>Siegel verdient</T>
        <T center color={c.soft}>Du hast „{title}“ gelesen und nachgesprochen.{added > 0 ? ` ${added === 1 ? 'Ein neues Wort ist' : `${added} neue Wörter sind`} jetzt in der Wiederholung.` : ''}</T>
        <T variant="label" color={c.red} center>HSK {level}: {got} von {atLevel.length} Siegeln</T>
        {added > 0 && (
          <Button title="Wörter jetzt wiederholen" icon="cards-outline" style={{ alignSelf: 'stretch', marginTop: 12 }} onPress={() => router.replace('/review')} />
        )}
        <Button title="Zur Startseite" icon="home-outline" kind={added > 0 ? 'secondary' : 'primary'} style={{ alignSelf: 'stretch', marginTop: added > 0 ? 0 : 12 }}
          onPress={() => (router.canDismiss() ? router.dismissAll() : router.replace('/'))} />
      </Appear>
    </View>
  );
}


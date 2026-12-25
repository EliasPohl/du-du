// Schreiben üben: Wörter Zeichen für Zeichen nachschreiben. Erst mit Vorlage, auf Wunsch aus dem Gedächtnis.
// Aufruf ohne Wort: eine Runde aus Wiederholungs- und neuen Wörtern der eigenen Stufe. Mit ?w=…: nur dieses Wort.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { lookupWord, meaningOf, WORDS } from '@/lib/data';
import { speakWord } from '@/lib/speech';
import { actions, getState } from '@/lib/store';
import { loadStrokes } from '@/lib/strokes';
import type { CharStrokes } from '@/lib/strokes-math';
import { pickWords } from '@/lib/writing';
import { Button, EmptyState, Hz, IconButton, ProgressBar, Row, Segmented, T } from '@/ui/kit';
import { useLayout, useShortcuts } from '@/ui/layout';
import { sideNavWidth } from '@/ui/side-nav';
import { StrokeOrder } from '@/ui/stroke-order';
import { useStudyTime } from '@/ui/study-time';
import { maxContentWidth, maxWideWidth, useTheme } from '@/ui/theme';
import { WritePad, type PadResult } from '@/ui/write-pad';

const isHan = (ch: string) => /\p{Script=Han}/u.test(ch);

export default function Write() {
  const { c, hz } = useTheme();
  useStudyTime();
  const { w } = useLocalSearchParams<{ w?: string }>();
  const { width, height } = useWindowDimensions();
  const [queue] = useState(() => {
    if (w) return [w];
    const s = getState();
    return pickWords({
      level: s.settings.level ?? 1, vocab: WORDS, learning: Object.keys(s.cards), written: s.progress.written,
    });
  });
  const [i, setI] = useState(0);
  const [ci, setCi] = useState(0); // Zeichen im Wort
  const [template, setTemplate] = useState(true);
  const [loaded, setLoaded] = useState<{ char: string; data: CharStrokes | null } | null>(null);
  const [result, setResult] = useState<PadResult | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [showOrder, setShowOrder] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const word = queue[i];
  const chars = useMemo(() => [...(word ?? '')].filter(isHan), [word]);
  const entry = word ? lookupWord(word) : undefined;
  const char = chars[ci];

  // undefined = lädt noch, null = keine Strichdaten
  const data = char && loaded?.char === char ? loaded.data : undefined;
  useEffect(() => {
    if (!char) return;
    let alive = true;
    loadStrokes(char).then((d) => alive && setLoaded({ char, data: d })).catch(() => alive && setLoaded({ char, data: null }));
    return () => { alive = false; };
  }, [char]);

  useEffect(() => { if (word) speakWord(word); }, [word]);

  // Feld so groß wie möglich: Breite der Spalte, aber Platz für Kopf und Knöpfe lassen (auch quer).
  // Am Laptop stehen Wort und Knöpfe daneben, das Feld bekommt fast die ganze Höhe.
  const { wide } = useLayout();
  const size = Math.round(wide
    ? Math.max(260, Math.min(height - 190, 560, Math.min(width - sideNavWidth, maxWideWidth) - 410))
    : Math.max(220, Math.min(Math.min(width, maxContentWidth) - 40, height - 430, 440)));
  useShortcuts({ Space: word ? () => speakWord(word) : undefined });

  if (!word) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: c.paper, padding: 20 }} edges={['bottom', 'left', 'right']}>
        <EmptyState icon="draw" title="Alles geschrieben" text="Für deine Stufe gibt es gerade keine neuen Wörter. Wähle eine andere Stufe oder schreibe ein Wort aus der Wortliste."
          action={{ title: 'Zurück', onPress: () => router.back() }} />
      </SafeAreaView>
    );
  }

  const nextChar = (r: PadResult) => {
    const total = mistakes + r.mistakes;
    setMistakes(total);
    if (ci + 1 < chars.length) { setCi(ci + 1); setShowOrder(false); return; }
    actions.recordWriting(word);
    setResult({ mistakes: total, hints: r.hints });
  };
  const nextWord = () => {
    setResult(null); setMistakes(0); setCi(0); setShowOrder(false);
    if (i + 1 < queue.length) setI(i + 1);
    else setI(queue.length);
  };

  if (i >= queue.length) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: c.paper, padding: 20 }} edges={['bottom', 'left', 'right']}>
        <Stack.Screen options={{ title: 'Geschafft' }} />
        <Animated.View entering={FadeIn.duration(300)}>
          <EmptyState icon="check-decagram" title={queue.length === 1 ? 'Gut geschrieben!' : `${queue.length} Wörter geschrieben`}
            text="Schreiben verankert die Zeichen im Gedächtnis. Eine neue Runde wartet, wann immer du magst."
            action={{ title: 'Fertig', icon: 'check', onPress: () => router.back() }} />
        </Animated.View>
      </SafeAreaView>
    );
  }

  const progress = queue.length > 1 && <ProgressBar value={(i + (result ? 1 : 0)) / queue.length} height={6} />;
  const about = (
    <>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1, gap: 2 }}>
            <T variant="title" color={c.red}>{entry?.pinyin ?? ''}</T>
            <T color={c.soft} lines={2}>{entry ? meaningOf(entry) : ''}</T>
          </View>
          <IconButton icon="volume-high" label="Anhören" color={c.ink} onPress={() => speakWord(word)} />
        </Row>
        {chars.length > 1 && <Row gap={8} style={{ justifyContent: 'center' }}>
          {chars.map((ch, k) => (
            <View key={k} style={{ width: 52, height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
              backgroundColor: k === ci && !result ? c.redBg : c.card }}>
              {k < ci || result ? <Hz size={hz(30)}>{ch}</Hz> : <T variant="label" color={k === ci ? c.red : c.soft}>{k + 1}</T>}
            </View>
          ))}
        </Row>}
    </>
  );
  const pad = (
        <View style={{ alignItems: 'center' }}>
          {result ? (
            <Animated.View entering={FadeIn.duration(250)} style={{ width: size, gap: 14, alignItems: 'center', paddingVertical: 12 }}>
              <Hz size={hz(Math.min(120, Math.round(size / Math.max(1.6, chars.length))))} bold>{word}</Hz>
              <T variant="title" center>{result.mistakes === 0 ? 'Ohne Fehler!' : result.mistakes === 1 ? 'Ein Fehlversuch' : `${result.mistakes} Fehlversuche`}</T>
              <T center color={c.soft}>
                {result.mistakes === 0 && template ? 'Probier es beim nächsten Mal ohne Vorlage.' : result.mistakes === 0 ? 'Aus dem Gedächtnis, stark.' : 'Mit jedem Mal sitzt die Reihenfolge besser.'}
              </T>
            </Animated.View>
          ) : showOrder && char ? (
            <StrokeOrder word={char} size={size - 40} />
          ) : data ? (
            <WritePad data={data} size={size} template={template} onDone={nextChar} key={`${i}-${ci}-${attempt}`} />
          ) : data === null ? (
            <T color={c.soft}>Für dieses Zeichen gibt es keine Strichdaten.</T>
          ) : (
            <View style={{ width: size, height: size, borderRadius: 18, backgroundColor: c.card }} />
          )}
        </View>
  );
  const controls = (
    <>
        {result ? (
          <Row>
            <Button title="Nochmal" icon="restore" kind="secondary" style={{ flex: 1 }}
              onPress={() => { setResult(null); setMistakes(0); setCi(0); setAttempt(attempt + 1); }} />
            <Button title={i + 1 < queue.length ? 'Nächstes Wort' : 'Fertig'} icon={i + 1 < queue.length ? 'skip-next' : 'check'} style={{ flex: 1 }} onPress={nextWord} />
          </Row>
        ) : (
          <>
            <Segmented options={[{ value: 'on', label: 'Mit Vorlage' }, { value: 'off', label: 'Aus dem Kopf' }]}
              value={template ? 'on' : 'off'} onChange={(v) => setTemplate(v === 'on')} />
            <Row>
              <Button title={showOrder ? 'Schreiben' : 'Vorführen'} icon={showOrder ? 'draw' : 'play'} kind="secondary" style={{ flex: 1 }} onPress={() => setShowOrder(!showOrder)} />
              <Button title="Von vorn" icon="restore" kind="secondary" style={{ flex: 1 }} onPress={() => { setShowOrder(false); setAttempt(attempt + 1); }} />
            </Row>
          </>
        )}
    </>
  );
  const title = queue.length > 1 ? `Schreiben ${i + 1}/${queue.length}` : 'Schreiben';

  if (wide) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }} edges={['bottom', 'left', 'right']}>
        <Stack.Screen options={{ title }} />
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 20, gap: 20 }}>
          {progress}
          <View style={{ flexDirection: 'row', gap: 40, justifyContent: 'center' }}>
            {pad}
            <View style={{ flex: 1, maxWidth: 400, minWidth: 0, gap: 14, height: size, justifyContent: 'space-between' }}>
              <View style={{ gap: 20 }}>{about}</View>
              <View style={{ gap: 10 }}>{controls}</View>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }} edges={['bottom', 'left', 'right']}>
      <Stack.Screen options={{ title }} />
      <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 4, gap: 14 }}>
        {progress}
        {about}
        {pad}
      </View>
      <View style={{ paddingHorizontal: 20, paddingBottom: 16, paddingTop: 8, gap: 10 }}>{controls}</View>
    </SafeAreaView>
  );
}

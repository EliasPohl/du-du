// Schreiben üben: Wörter Zeichen für Zeichen nachschreiben. Erst mit Vorlage, auf Wunsch aus dem Gedächtnis.
// Aufruf ohne Wort: eine Runde aus Wiederholungs- und neuen Wörtern der eigenen Stufe. Mit ?w=…: nur dieses Wort.
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { lookupWord, meaningOf, WORDS } from '@/lib/data';
import { speakWord } from '@/lib/speech';
import { actions, getState } from '@/lib/store';
import { loadStrokes } from '@/lib/strokes';
import type { CharStrokes } from '@/lib/strokes-math';
import { pickWords } from '@/lib/writing';
import { goBack } from '@/ui/back';
import { Appear, Button, EmptyState, Hz, IconButton, ProgressBar, Row, Segmented, T } from '@/ui/kit';
import { useLargeText, useLayout, useShortcuts } from '@/ui/layout';
import { sideNavWidth } from '@/ui/side-nav';
import { StrokeOrder } from '@/ui/stroke-order';
import { useStudyTime } from '@/ui/study-time';
import { maxContentWidth, maxWideWidth, useTheme } from '@/ui/theme';
import { PAD_TEXT, WritePad, type PadResult } from '@/ui/write-pad';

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

  // Feld so groß wie möglich. Wie viel Platz bleibt, hängt von Handy, Systemleisten und Schriftgröße ab, darum wird gemessen.
  // Am Laptop und auf dem quer gehaltenen Tablet stehen Wort und Knöpfe daneben, das Feld bekommt fast die ganze Höhe.
  const { wide } = useLayout();
  const large = useLargeText();
  const beside = !wide && width >= maxContentWidth && height < 800;
  const [room, setRoom] = useState({ width: 0, height: 0 });
  const size = Math.round(wide
    ? Math.max(260, Math.min(height - 190, 560, Math.min(width - sideNavWidth, maxWideWidth) - 410))
    : Math.max(160, Math.min(room.width, room.height - PAD_TEXT, 440)));
  /** Kleines Handy: Was über dem Feld steht, rückt zusammen. So bleibt genug Platz zum Schreiben mit dem Finger. */
  const small = !wide && !beside && height < 700, box = small ? 36 : 52;
  useShortcuts({ Space: word ? () => speakWord(word) : undefined });

  if (!queue.length) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: c.paper, padding: 20 }} edges={['bottom', 'left', 'right']}>
        <EmptyState icon="draw" title="Alles geschrieben" text="Für deine Stufe gibt es gerade keine neuen Wörter. Wähle eine andere Stufe oder schreibe ein Wort aus der Wortliste."
          action={{ title: 'Zurück', onPress: goBack }} />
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
        <Appear duration={300}>
          <EmptyState icon="check-decagram" title={queue.length === 1 ? 'Gut geschrieben!' : `${queue.length} Wörter geschrieben`}
            text="Schreiben verankert die Zeichen im Gedächtnis. Eine neue Runde wartet, wann immer du magst."
            action={{ title: 'Fertig', icon: 'check', onPress: goBack }} />
        </Appear>
      </SafeAreaView>
    );
  }

  const progress = queue.length > 1 && <ProgressBar label={`Wort ${i + 1} von ${queue.length}`} value={(i + (result ? 1 : 0)) / queue.length} height={6} />;
  const boxes = chars.length > 1 && (
        <Row gap={small ? 6 : 8} style={{ justifyContent: 'center' }}>
          {chars.map((ch, k) => (
            <View key={k} style={{ width: box, height: box, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
              backgroundColor: k === ci && !result ? c.redBg : c.card }}>
              {k < ci || result ? <Hz size={Math.min(hz(30), box - 10)}>{ch}</Hz> : <T variant="label" color={k === ci ? c.red : c.soft}>{k + 1}</T>}
            </View>
          ))}
        </Row>
  );
  const inRow = small && chars.length === 2;
  const about = (
    <>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1, gap: 2 }}>
            <T heading={false} variant="title" color={c.red}>{entry?.pinyin ?? ''}</T>
            <T color={c.soft} lines={small && !large ? 1 : 2}>{entry ? meaningOf(entry) : ''}</T>
          </View>
          {inRow && boxes}
          <IconButton icon="volume-high" label="Anhören" color={c.ink} onPress={() => speakWord(word)} />
        </Row>
        {!inRow && boxes}
    </>
  );
  const pad = (
        <View style={{ alignItems: 'center' }}>
          {result ? (
            <Appear duration={250} style={{ width: wide ? size : '100%', gap: 14, alignItems: 'center', paddingVertical: 12 }}>
              <Hz size={Math.round(Math.min(hz(120), size / Math.max(1.6, chars.length), wide ? size : room.height / 3))} bold>{word}</Hz>
              <T variant="title" center>{result.mistakes === 0 ? 'Ohne Fehler!' : result.mistakes === 1 ? 'Ein Fehlversuch' : `${result.mistakes} Fehlversuche`}</T>
              <T center color={c.soft}>
                {result.mistakes === 0 && template ? 'Probier es beim nächsten Mal ohne Vorlage.' : result.mistakes === 0 ? 'Aus dem Gedächtnis, stark.' : 'Mit jedem Mal sitzt die Reihenfolge besser.'}
              </T>
            </Appear>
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
  // Neben dem Feld ist für zwei Knöpfe in einer Reihe kein Platz.
  const column = beside && { flexDirection: 'column' as const, alignItems: 'stretch' as const }, fill = beside ? undefined : { flex: 1 };
  const controls = (
    <>
        {result ? (
          <Row style={column}>
            <Button title="Nochmal" icon="restore" kind="secondary" style={fill}
              onPress={() => { setResult(null); setMistakes(0); setCi(0); setAttempt(attempt + 1); }} />
            <Button title={i + 1 < queue.length ? 'Nächstes Wort' : 'Fertig'} icon={i + 1 < queue.length ? 'skip-next' : 'check'} style={fill} onPress={nextWord} />
          </Row>
        ) : (
          <>
            <Segmented options={[{ value: 'on', label: 'Mit Vorlage' }, { value: 'off', label: 'Aus dem Kopf' }]}
              value={template ? 'on' : 'off'} onChange={(v) => setTemplate(v === 'on')} />
            <Row style={column}>
              <Button title={showOrder ? 'Schreiben' : 'Vorführen'} icon={showOrder ? 'draw' : 'play'} kind="secondary" style={fill} onPress={() => setShowOrder(!showOrder)} />
              <Button title="Von vorn" icon="restore" kind="secondary" style={fill} onPress={() => { setShowOrder(false); setAttempt(attempt + 1); }} />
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

  const field = <View style={{ flex: 1 }} onLayout={(e) => setRoom(e.nativeEvent.layout)}>{room.height > 0 && pad}</View>;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }} edges={['bottom', 'left', 'right']}>
      <Stack.Screen options={{ title }} />
      <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 4, gap: small ? 10 : 14 }}>
        {progress}
        {beside ? (
          <View style={{ flex: 1, flexDirection: 'row', gap: 24 }}>
            {field}
            <View style={{ width: 260, justifyContent: 'space-between', paddingBottom: 16 }}>
              <View style={{ gap: 20 }}>{about}</View>
              <View style={{ gap: 10 }}>{controls}</View>
            </View>
          </View>
        ) : <>{about}{field}</>}
      </View>
      {!beside && <View style={{ paddingHorizontal: 20, paddingBottom: 16, paddingTop: 8, gap: 10 }}>{controls}</View>}
    </SafeAreaView>
  );
}

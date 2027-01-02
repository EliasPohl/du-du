// Kurze Einführung: fünf Seiten, je eine Idee, mit echten Bausteinen der App als Bild.
// Nach Material 3 und den Onboarding-Regeln von NN/g: kurz, jederzeit überspringbar, später unter „Ich“ wieder aufrufbar.
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { BackHandler, ScrollView, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { speakSentence } from '@/lib/speech';
import { actions } from '@/lib/store';
import { goBack } from '@/ui/back';
import { Button, Hz, Icon, PressableScale, Row, Seal, spoken, T } from '@/ui/kit';
import { WRITE_WITH } from '@/ui/layout';
import { StrokeOrder } from '@/ui/stroke-order';
import { maxContentWidth, useTheme } from '@/ui/theme';

/** Kleiner Satz mit Pinyin über jedem Wort, wie in der Lektion. */
function Sentence({ words, mark }: { words: [string, string][]; mark?: number }) {
  const { c, hz } = useTheme();
  return (
    <View accessible role="group" accessibilityLabel={spoken(words.map(([w]) => w).join(''), words.map(([, p]) => p).join(' '))}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
      {words.map(([w, p], i) => (
        <View key={i} style={{ alignItems: 'center', paddingHorizontal: 4, borderRadius: 10, backgroundColor: i === mark ? c.redBg : 'transparent' }}>
          <T size={15} color={c.red}>{p}</T>
          <Hz size={hz(34)}>{w}</Hz>
        </View>
      ))}
    </View>
  );
}

function ReadPicture() {
  const { c } = useTheme();
  return (
    <View style={{ gap: 14, alignItems: 'center' }}>
      <Sentence words={[['我', 'wǒ'], ['有', 'yǒu'], ['一', 'yì'], ['只', 'zhī'], ['猫', 'māo']]} mark={4} />
      <View style={{ backgroundColor: c.raised, borderRadius: 18, padding: 14, gap: 4, alignSelf: 'stretch' }}>
        <Row gap={12}>
          <Hz size={36} bold>猫</Hz>
          <View style={{ flex: 1 }}>
            <T heading={false} variant="heading" color={c.red}>māo</T>
            <T variant="small" color={c.soft}>Katze, HSK 2</T>
          </View>
          <Icon name="star-outline" size={26} color={c.soft} />
        </Row>
      </View>
    </View>
  );
}

function ListenPicture() {
  const { c } = useTheme();
  return (
    <View style={{ gap: 18, alignItems: 'center' }}>
      <Sentence words={[['我', 'wǒ'], ['叫', 'jiào'], ['王明', 'Wáng Míng']]} />
      <Row gap={10} style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
        {['Pinyin', 'Deutsch', 'Langsam'].map((l, i) => (
          <View key={l} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, backgroundColor: i === 2 ? c.ink : c.card }}>
            <T variant="label" color={i === 2 ? c.paper : c.ink}>{l}</T>
          </View>
        ))}
      </Row>
      <Button title="Probe anhören" icon="volume-high" kind="secondary" onPress={() => speakSentence('h1-wang-jia', 0, '我叫王明。')} />
    </View>
  );
}

function SpeakPicture() {
  const { c } = useTheme();
  const syl: [string, string, string, number][] = [['我', 'wǒ', c.jade, 100], ['叫', 'jiào', c.jade, 100], ['王', 'Wáng', c.gold, 50], ['明', 'Míng', c.jade, 100]];
  return (
    <View style={{ gap: 18, alignItems: 'center' }}>
      <View style={{ width: 104, height: 104, borderRadius: 52, backgroundColor: c.redFill, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="microphone" size={46} color={c.onRed} />
      </View>
      <Row gap={14} style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
        {syl.map(([h, p, col, percent]) => (
          <View key={h} style={{ alignItems: 'center', gap: 4 }}>
            <Hz size={34}>{h}</Hz>
            <T size={15} weight="700" color={col}>{p}</T>
            <T size={15} weight="700" color={col}>{percent} %</T>
          </View>
        ))}
      </Row>
    </View>
  );
}

function WritePicture() {
  return (
    <View style={{ alignItems: 'center' }}>
      <StrokeOrder word="写" size={150} />
    </View>
  );
}

function KeepPicture() {
  const { c } = useTheme();
  return (
    <View style={{ gap: 18, alignItems: 'center' }}>
      <Row gap={10}>
        <Seal char="家" size={64} />
        <Seal char="雨" size={64} />
        <Seal char="茶" size={64} />
        <Seal size={64} filled={false} dashed color={c.soft} />
      </Row>
      <Row gap={12} style={{ backgroundColor: c.card, borderRadius: 18, padding: 14, alignSelf: 'stretch' }}>
        <Icon name="cards-outline" size={28} color={c.red} />
        <T variant="label" style={{ flex: 1 }}>3 Wörter wiederholen</T>
        <Icon name="chevron-right" size={26} color={c.soft} />
      </Row>
    </View>
  );
}

const PAGES: { title: string; text: string; picture: () => ReactNode }[] = [
  { title: 'Lesen', picture: ReadPicture,
    text: 'Jeden Tag wartet ein kurzer Text auf deiner Stufe. Tippe auf ein Wort: Du siehst Bedeutung, Aussprache und wie das Zeichen geschrieben wird. Mit dem Stern merkst du es dir.' },
  { title: 'Hören', picture: ListenPicture,
    text: 'Jeder Satz wird dir vorgelesen, normal oder langsam. Oben blendest du Pinyin und die deutsche Übersetzung ein oder aus.' },
  { title: 'Nachsprechen', picture: SpeakPicture,
    text: 'Tippe auf das Mikrofon und sprich den Satz nach. Die App zeigt dir unter jedem Zeichen in Prozent, wie gut es klang. Du kannst dich auch selbst anhören.' },
  { title: 'Schreiben', picture: WritePicture,
    text: `Schreib die Zeichen selbst, ${WRITE_WITH}. Die App prüft jeden Strich und hilft dir, wenn er nicht passt. Du findest die Übung im Tab „Schreiben“ und im Wort-Fenster.` },
  { title: 'Dranbleiben', picture: KeepPicture,
    text: 'Für jeden Text, den du liest und nachsprichst, bekommst du ein Siegel. Gemerkte Wörter fragt die App zur richtigen Zeit wieder ab. Zehn Minuten am Tag reichen.' },
];

export default function Tour() {
  const { c } = useTheme();
  const { width: screen } = useWindowDimensions();
  // Auf Tablets ist die Spalte schmaler als der Bildschirm (_layout.tsx).
  const width = Math.min(screen, maxContentWidth);
  const [page, setPage] = useState(0);
  const ref = useRef<ScrollViewInstance>(null);
  /** Ziel eines Knopf-Wechsels; solange die Seite dorthin gleitet, zählt das Wischen nicht. */
  const target = useRef<number | null>(null);
  const last = page === PAGES.length - 1;

  const finish = () => {
    actions.updateSettings({ tourSeen: true });
    goBack();
  };
  const go = (i: number) => {
    target.current = i;
    setPage(i);
    ref.current?.scrollTo({ x: i * width, animated: true });
  };
  // Die Zurück-Taste des Handys blättert zurück wie der Knopf. Beim ersten Start liegt unter der Einführung nichts, sie schloss sonst die App.
  const turnBack = useEffectEvent(() => {
    if (page === 0) return false;
    go(page - 1);
    return true;
  });
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => turnBack());
    return () => sub.remove();
  }, []);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    if (target.current != null) {
      if (Math.abs(x - target.current * width) > 2) return;
      target.current = null;
    }
    const i = Math.round(x / width);
    if (i !== page && i >= 0 && i < PAGES.length) setPage(i);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }} edges={['top', 'bottom', 'left', 'right']}>
      <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap', rowGap: 0, paddingHorizontal: 20, paddingTop: 8, minHeight: 56 }}>
        <T variant="label" color={c.soft}>Kurze Einführung</T>
        {!last && (
          <PressableScale onPress={finish} label="Einführung überspringen" style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 8 }}>
            <T variant="label" color={c.red}>Überspringen</T>
          </PressableScale>
        )}
      </Row>
      <ScrollView ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={onScroll}
        onScroll={onScroll} scrollEventThrottle={64} style={{ flex: 1 }}>
        {PAGES.map((p, i) => (
          <ScrollView key={p.title} style={{ width }} contentContainerStyle={{ padding: 24, gap: 28, flexGrow: 1, justifyContent: 'center' }}
            role="group" accessibilityLabel={`Seite ${i + 1} von ${PAGES.length}: ${p.title}`}>
            <p.picture />
            <View style={{ gap: 10 }}>
              <T variant="display">{p.title}</T>
              <T color={c.soft}>{p.text}</T>
            </View>
          </ScrollView>
        ))}
      </ScrollView>
      <View style={{ padding: 20, paddingTop: 8, gap: 16 }}>
        <Row gap={8} style={{ justifyContent: 'center' }}>
          {PAGES.map((p, i) => (
            <View key={p.title} accessibilityElementsHidden importantForAccessibility="no"
              style={{ width: i === page ? 24 : 8, height: 8, borderRadius: 4, backgroundColor: i === page ? c.redFill : c.line }} />
          ))}
        </Row>
        <Row>
          {page > 0 && <Button title="Zurück" kind="secondary" style={{ flex: 1 }} onPress={() => go(page - 1)} />}
          <Button title={last ? "Los geht's" : 'Weiter'} style={{ flex: 1 }}
            onPress={() => (last ? finish() : go(page + 1))} />
        </Row>
      </View>
    </SafeAreaView>
  );
}

import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { lookupWord, meaningOf, textById } from '@/lib/data';
import { speak } from '@/lib/speech';
import { dueCards } from '@/lib/srs';
import { actions, getState } from '@/lib/store';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Button, Card, EmptyState, ProgressBar, Row, Screen, T } from '@/ui/kit';
import { useTheme } from '@/ui/theme';

export default function Review() {
  const { c, hz } = useTheme();
  // Die Reihenfolge wird beim Öffnen festgelegt, damit Karten nicht springen.
  const [queue] = useState(() => dueCards(Object.values(getState().cards)));
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const [knewCount, setKnew] = useState(0);

  if (i >= queue.length) {
    return (
      <Screen edges={['bottom', 'left', 'right']}>
        <Animated.View entering={FadeIn.duration(300)}>
          {queue.length ? (
            <EmptyState icon="check-decagram" title="Alles wiederholt!" text={`${knewCount} von ${queue.length} gewusst. Die nächsten Wörter kommen, wenn sie dran sind.`}
              action={{ title: 'Fertig', icon: 'check', onPress: () => router.back() }} />
          ) : (
            <EmptyState icon="coffee-outline" title="Gerade ist nichts fällig" text="Tippe beim Lesen auf Wörter, dann tauchen sie hier zur richtigen Zeit wieder auf."
              action={{ title: 'Zurück', icon: 'arrow-left', onPress: () => router.back() }} />
          )}
        </Animated.View>
      </Screen>
    );
  }

  const card = queue[i];
  const w = lookupWord(card.hanzi);
  const src = card.fromText ? textById(card.fromText) : undefined;
  const example = src?.sentences.find((s) => s.words.some((t) => t.w === card.hanzi));
  const gloss = src?.sentences.flatMap((s) => s.words).find((t) => t.w === card.hanzi)?.g;

  const answer = (knew: boolean) => {
    actions.reviewWord(card.hanzi, knew);
    if (knew) setKnew(knewCount + 1);
    setShown(false);
    setI(i + 1);
  };

  return (
    <Screen edges={['bottom', 'left', 'right']}>
      <T variant="small" color={c.soft} center>{i + 1} von {queue.length}</T>
      <ProgressBar value={i / queue.length} color={c.jade} height={8} />
      <Animated.View key={i} entering={FadeInDown.duration(250)}>
      <Card label="Karte aufdecken" style={{ alignItems: 'center', paddingVertical: 40, gap: 12, minHeight: 280, justifyContent: 'center' }} onPress={() => { setShown(true); speak(card.hanzi, { rate: 0.7 }); }}>
        <T size={hz(72)} style={{ lineHeight: hz(90), fontFamily: undefined, fontWeight: '700' }}>{card.hanzi}</T>
        {shown ? (
          <View style={{ alignItems: 'center', gap: 6 }}>
            <T size={24} weight="600" color={c.red}>{w?.pinyin ?? ''}</T>
            <T size={18} center>{gloss ?? (w ? meaningOf(w, 3) : '')}</T>
            {example && (
              <View style={{ marginTop: 12, alignItems: 'center' }}>
                <T size={hz(20)} center>{example.words.map((t) => t.w).join('')}</T>
                <T size={15} color={c.soft} center>{example.de}</T>
              </View>
            )}
          </View>
        ) : <T color={c.soft}>Weißt du es? Dann tippe zum Aufdecken.</T>}
      </Card>
      </Animated.View>
      {shown ? (
        <Row>
          <Button title="Nochmal" icon="restore" kind="secondary" style={{ flex: 1 }} onPress={() => answer(false)} />
          <Button title="Gewusst" icon="check" style={{ flex: 1 }} onPress={() => answer(true)} />
        </Row>
      ) : (
        <Button title="Aufdecken" icon="eye-outline" kind="secondary" onPress={() => { setShown(true); speak(card.hanzi, { rate: 0.7 }); }} />
      )}
    </Screen>
  );
}

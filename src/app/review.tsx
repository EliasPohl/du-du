import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { lookupWord, shortMeaning, textById } from '@/lib/data';
import { speak } from '@/lib/speech';
import { dueCards } from '@/lib/srs';
import { actions, getState } from '@/lib/store';
import { Button, Card, Row, Screen, T } from '@/ui/kit';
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
      <Screen>
        <T size={64} center>✅</T>
        <T size={26} weight="800" center>{queue.length ? 'Alles wiederholt!' : 'Gerade ist nichts fällig.'}</T>
        {queue.length > 0 && <T size={17} color={c.soft} center>{knewCount} von {queue.length} gewusst.</T>}
        <Button title="Zurück" onPress={() => router.back()} />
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
    <Screen>
      <T size={15} color={c.soft} center>{i + 1} von {queue.length}</T>
      <Card style={{ alignItems: 'center', paddingVertical: 40, gap: 12 }} onPress={() => { setShown(true); speak(card.hanzi, { rate: 0.7 }); }}>
        <T size={hz(72)} weight="700">{card.hanzi}</T>
        {shown ? (
          <View style={{ alignItems: 'center', gap: 6 }}>
            <T size={24} weight="600" color={c.red}>{w?.pinyin ?? ''}</T>
            <T size={18} center>{gloss ?? (w ? shortMeaning(w.meaning, 3) : '')}</T>
            {example && (
              <View style={{ marginTop: 12, alignItems: 'center' }}>
                <T size={hz(20)} center>{example.words.map((t) => t.w).join('')}</T>
                <T size={15} color={c.soft} center>{example.de}</T>
              </View>
            )}
          </View>
        ) : <T size={16} color={c.soft}>Antippen zum Aufdecken</T>}
      </Card>
      {shown ? (
        <Row>
          <Button title="Nochmal" kind="secondary" style={{ flex: 1 }} onPress={() => answer(false)} />
          <Button title="Gewusst" style={{ flex: 1 }} onPress={() => answer(true)} />
        </Row>
      ) : (
        <Button title="Aufdecken" kind="secondary" onPress={() => { setShown(true); speak(card.hanzi, { rate: 0.7 }); }} />
      )}
    </Screen>
  );
}

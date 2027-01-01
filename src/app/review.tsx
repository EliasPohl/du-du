import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { glossOf, lookupWord, meaningOf, textById } from '@/lib/data';
import { speakWord } from '@/lib/speech';
import { dueCards, type WordCard } from '@/lib/srs';
import { actions, getState } from '@/lib/store';
import { Appear, BottomBar, Button, Card, EmptyState, Hz, IconButton, ProgressBar, Row, Screen, spoken, T, useFromTop } from '@/ui/kit';
import { hasMouse, useLayout, useShortcuts } from '@/ui/layout';
import { useStudyTime } from '@/ui/study-time';
import { useTheme } from '@/ui/theme';

/** Zurück zu den Tabs. Nach einem Siegel läge sonst die gerade fertige Geschichte darunter. */
const goHome = () => (router.canDismiss() ? router.dismissAll() : router.replace('/'));

/** So lange zählt ein zweiter Tipp noch zum ersten (Doppeltipp wie bei Android, in Millisekunden). */
const DOUBLE_TAP = 300;
const now = () => Date.now();

export default function Review() {
  const { c, hz } = useTheme();
  const { wide } = useLayout();
  const { height } = useWindowDimensions();
  useStudyTime();
  // Die Reihenfolge wird beim Öffnen festgelegt, damit Karten nicht springen.
  const [queue, setQueue] = useState(() => dueCards(Object.values(getState().cards)));
  const [i, setI] = useState(0);
  const scroller = useFromTop(i);
  const [shown, setShown] = useState(false);
  const revealed = useRef(0);
  /** Bewertung je Karte; übersprungene Karten bleiben fällig. */
  const [rated, setRated] = useState<Record<number, boolean>>({});
  /** Am Ende der Runde: fällige Karten, die noch nicht dran waren. */
  const [rest, setRest] = useState<WordCard[]>([]);
  const knewCount = Object.values(rated).filter(Boolean).length;
  const ratedCount = Object.keys(rated).length;
  const open = i < queue.length && rated[i] === undefined;
  // Laptop: Leertaste deckt auf, dann 1 oder 2 wie bei Anki.
  useShortcuts({
    Space: open && !shown ? () => reveal() : undefined,
    1: open && shown ? () => answer(false) : undefined,
    2: open && shown ? () => answer(true) : undefined,
  });

  if (i >= queue.length) {
    // Eine Runde hat höchstens 20 Karten. Warten noch mehr, steht hier nicht „Alles wiederholt“.
    const again = () => { setQueue(rest); setRest([]); setRated({}); setShown(false); setI(0); };
    return (
      <Screen edges={['bottom', 'left', 'right']}>
        <Appear duration={300}>
          {queue.length ? (
            <EmptyState icon="check-decagram" title={rest.length ? 'Runde geschafft!' : 'Alles wiederholt!'} text={`${knewCount} von ${ratedCount} gewusst.${ratedCount < queue.length ? ` ${queue.length - ratedCount} übersprungen, die kommen beim nächsten Mal wieder.` : ''} ${rest.length ? 'Es warten noch weitere Wörter. Du kannst auch später weitermachen.' : 'Die nächsten Wörter kommen, wenn sie dran sind.'}`}
              action={{ title: 'Fertig', icon: 'check', onPress: goHome }} />
          ) : (
            <EmptyState icon="coffee-outline" title="Gerade ist nichts fällig" text="Merke dir Wörter mit dem Stern, und nach jedem Siegel kommen die neuen Wörter der Geschichte dazu. Sie tauchen hier zur richtigen Zeit wieder auf."
              action={{ title: 'Zurück', onPress: goHome }} />
          )}
          {rest.length > 0 && <Button title="Noch eine Runde" icon="cards-outline" kind="secondary" onPress={again} />}
        </Appear>
      </Screen>
    );
  }

  const card = queue[i];
  const w = lookupWord(card.hanzi);
  const src = card.fromText ? textById(card.fromText) : undefined;
  const example = src?.sentences.find((s) => s.words.some((t) => t.w === card.hanzi));
  const token = src?.sentences.flatMap((s) => s.words).find((t) => t.w === card.hanzi);
  const gloss = token && glossOf(token);

  const done = rated[i];
  const goTo = (n: number) => {
    if (n >= queue.length) {
      const seen = new Set(queue.map((k) => k.hanzi));
      setRest(dueCards(Object.values(getState().cards), new Date(), Infinity).filter((k) => !seen.has(k.hanzi)).slice(0, 20));
    }
    setShown(rated[n] !== undefined); setI(n);
  };
  function reveal() { revealed.current = now(); setShown(true); speakWord(card.hanzi, token?.p); }
  function answer(knew: boolean) {
    actions.reviewWord(card.hanzi, knew);
    setRated({ ...rated, [i]: knew });
    goTo(i + 1);
  }
  /** Die Knöpfe stehen dort, wo eben noch „Aufdecken“ stand. Ein Doppeltipp soll die Karte nicht gleich bewerten. */
  const tap = (knew: boolean) => { if (now() - revealed.current > DOUBLE_TAP) answer(knew); };

  // Handy und Tablet quer: Die Knöpfe bleiben unten an derselben Stelle, und die Karte füllt den Platz darüber. Auf großen Bildschirmen
  // wäre sie so viel zu hoch, dort folgen sie gleich auf die Karte.
  const pinned = !wide && height < 1000, low = height < 700, small = pinned && low;
  const buttons = (
    <View style={{ flex: pinned ? 1 : undefined, gap: pinned ? 10 : 24 }}>
      {done !== undefined ? (
        <Row>
          <T variant="label" color={done ? c.jade : c.gold} style={{ flex: 1 }}>{done ? 'Schon bewertet: gewusst' : 'Schon bewertet: nochmal'}</T>
          <Button title="Weiter" onPress={() => goTo(i + 1)} />
        </Row>
      ) : shown ? (
        <Row>
          <Button title="Nochmal" icon="restore" kind="secondary" style={{ flex: 1 }} onPress={() => tap(false)} />
          <Button title="Gewusst" icon="check" style={{ flex: 1 }} onPress={() => tap(true)} />
        </Row>
      ) : (
        <Button title="Aufdecken" icon="eye-outline" kind="secondary" onPress={reveal} />
      )}
      {hasMouse && done === undefined && <T variant="small" color={c.soft} center>{shown ? 'Tasten: 1 für „Nochmal“, 2 für „Gewusst“' : 'Leertaste zum Aufdecken'}</T>}
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }} edges={['bottom', 'left', 'right']}>
      <ScrollView ref={scroller} style={!pinned && { flexGrow: 0 }} contentContainerStyle={{ flexGrow: 1, padding: 20, paddingTop: low ? 4 : 20, gap: low ? 14 : 24 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        {i > 0 ? <IconButton icon="chevron-left" label="Vorheriges Wort" color={c.ink} onPress={() => goTo(i - 1)} /> : <View style={{ width: 48 }} />}
        <T variant="label" color={c.soft} center>{i + 1} von {queue.length}</T>
        <IconButton icon="chevron-right" label={done === undefined ? 'Wort überspringen' : 'Nächstes Wort'} color={c.ink} onPress={() => goTo(i + 1)} />
      </Row>
      <ProgressBar label={`Wort ${i + 1} von ${queue.length}`} value={ratedCount / queue.length} color={c.jade} height={8} />
      <Appear key={i} rise={25} duration={250} style={{ flexGrow: 1 }}>
      <Card label={shown ? undefined : spoken(card.hanzi, 'Weißt du es? Dann tippe zum Aufdecken.')} touchOnly={shown} onPress={reveal}
        style={{ flexGrow: 1, alignItems: 'center', paddingVertical: low ? 20 : 40, gap: 12, minHeight: small ? 200 : 280, justifyContent: 'center' }}>
        <Hz size={hz(small ? 60 : 72)} bold center>{card.hanzi}</Hz>
        <View aria-live="polite">
        {shown ? (
          <View style={{ alignItems: 'center', gap: 6 }}>
            {/* Noch einmal anhören, wie bei Pleco und Anki: ohne die Karte neu aufzudecken. */}
            <Row gap={4}>
              <T size={24} weight="600" color={c.red}>{token?.p ?? w?.pinyin ?? ''}</T>
              <IconButton icon="volume-high" label="Noch einmal anhören" color={c.red} onPress={() => speakWord(card.hanzi, token?.p)} />
            </Row>
            <T size={18} center>{gloss ?? (w ? meaningOf(w, 3) : '')}</T>
            {example && (
              <View style={{ marginTop: 12, alignItems: 'center' }}>
                <Hz size={hz(22)} center>{example.words.map((t) => t.w).join('')}</Hz>
                <T size={15} color={c.soft} center>{example.de}</T>
              </View>
            )}
          </View>
        ) : <T center color={c.soft}>Weißt du es? Dann tippe zum Aufdecken.</T>}
        </View>
      </Card>
      </Appear>
      </ScrollView>
      {pinned ? <BottomBar>{buttons}</BottomBar> : <View style={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 48 }}>{buttons}</View>}
    </SafeAreaView>
  );
}

// Tab „Schreiben“: eigene Übung neben Lesen und Wörtern. Hier wählt man, was man schreibt.
// Das Schreibfeld selbst ist ein eigener Bildschirm (/write): Im Tab würde ein waagrechter Strich
// sonst zum nächsten Tab wischen.
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { LEVELS, meaningOf, WORDS } from '@/lib/data';
import { useApp } from '@/lib/store';
import { Button, Icon, PressableScale, Row, Screen, Segmented, T } from '@/ui/kit';
import { radius, useTheme, zh } from '@/ui/theme';

const PAGE = 36;

function WordTile({ hanzi, pinyin, meaning, done }: { hanzi: string; pinyin: string; meaning: string; done: number }) {
  const { c, hz } = useTheme();
  return (
    <PressableScale label={`${hanzi}, ${pinyin}, ${meaning}${done ? `, ${done} Mal geschrieben` : ''}`}
      onPress={() => router.push({ pathname: '/write', params: { w: hanzi } })}
      style={{ minWidth: 92, flexGrow: 1, minHeight: 92, borderRadius: 16, padding: 10, gap: 2, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: hz(30), lineHeight: hz(40), color: c.ink, fontFamily: zh[500] }}>{hanzi}</Text>
      <T size={14} color={c.red} lines={1}>{pinyin}</T>
      {done > 0 && (
        <View style={{ position: 'absolute', top: 6, right: 6 }}>
          <Icon name="check-circle" size={18} color={c.jade} />
        </View>
      )}
    </PressableScale>
  );
}

export default function Schreiben() {
  const { c } = useTheme();
  const myLevel = useApp((s) => s.settings.level) ?? 1;
  const cards = useApp((s) => s.cards);
  const written = useApp((s) => s.progress.written);
  const [level, setLevel] = useState<number>(myLevel);
  const [seenLevel, setSeenLevel] = useState(myLevel);
  if (seenLevel !== myLevel) { setSeenLevel(myLevel); setLevel(myLevel); }
  const [shown, setShown] = useState(PAGE);
  const [mineShown, setMineShown] = useState(12);

  const mine = useMemo(() => WORDS.filter((w) => cards[w.hanzi]), [cards]);
  const atLevel = useMemo(() => WORDS.filter((w) => w.level === level), [level]);
  const writtenCount = Object.keys(written).length;

  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <T variant="display">Schreiben</T>
        <T color={c.soft}>Zeichen Strich für Strich nachschreiben, mit Stift oder Finger.</T>
      </View>

      <View style={{ backgroundColor: c.card, borderRadius: radius.l, padding: 20, gap: 10 }}>
        <Row gap={14}>
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: c.redBg, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="draw" size={28} color={c.red} />
          </View>
          <View style={{ flex: 1 }}>
            <T variant="title">Übungsrunde</T>
            <T variant="small" color={c.soft}>Sechs Wörter: zuerst aus deinen Geschichten, dann neue aus HSK {myLevel}.</T>
          </View>
        </Row>
        <Button title="Runde starten" icon="play" testID="write-round" onPress={() => router.push('/write')} />
        {writtenCount > 0 && (
          <T variant="small" color={c.soft} center>{writtenCount === 1 ? 'Ein Wort' : `${writtenCount} Wörter`} schon geschrieben</T>
        )}
      </View>

      {mine.length > 0 && (
        <View style={{ gap: 10 }}>
          <T variant="heading">Deine Wörter</T>
          <T variant="small" color={c.soft} style={{ marginTop: -6 }}>Aus deinen Geschichten und mit Stern gemerkt.</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {mine.slice(0, mineShown).map((w) => <WordTile key={w.hanzi} hanzi={w.hanzi} pinyin={w.pinyin} meaning={meaningOf(w)} done={written[w.hanzi] ?? 0} />)}
          </View>
          {mine.length > mineShown && <Button title="Mehr zeigen" kind="secondary" onPress={() => setMineShown(mineShown + PAGE)} />}
        </View>
      )}

      <View style={{ gap: 10 }}>
        <T variant="heading">Wörter nach Stufe</T>
        <Segmented options={LEVELS.map((l) => ({ value: l as number, label: String(l), a11y: `HSK ${l}` }))} value={level}
          onChange={(l) => { setLevel(l); setShown(PAGE); }} />
        <T variant="small" color={c.soft}>{atLevel.length} Wörter in HSK {level}. Antippen zum Schreiben.</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {atLevel.slice(0, shown).map((w) => <WordTile key={w.hanzi} hanzi={w.hanzi} pinyin={w.pinyin} meaning={meaningOf(w)} done={written[w.hanzi] ?? 0} />)}
        </View>
        {atLevel.length > shown && <Button title="Mehr zeigen" kind="secondary" onPress={() => setShown(shown + PAGE)} />}
      </View>
    </Screen>
  );
}

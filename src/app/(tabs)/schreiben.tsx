// Tab „Schreiben“: eigene Übung neben Lesen und Wörtern. Hier wählt man, was man schreibt.
// Das Schreibfeld selbst ist ein eigener Bildschirm (/write): Im Tab würde ein waagrechter Strich
// sonst zum nächsten Tab wischen.
import { router, useScrollToTop } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LEVELS, meaningOf, myWords, THEMES, themeById, WORDS, WORDS_ABC } from '@/lib/data';
import { searchWords } from '@/lib/search';
import { useApp } from '@/lib/store';
import { Button, EmptyState, Icon, IconButton, ListItem, PressableScale, Row, Segmented, T, ToTop } from '@/ui/kit';
import { WRITE_WITH } from '@/ui/layout';
import { font, radius, useTheme, zh } from '@/ui/theme';
import { themeIcon } from '@/ui/theme-icons';
import { ThemeSheet } from '@/ui/theme-sheet';

// Kacheln kommen beim Scrollen von selbst dazu (wie Google Play, Spotify), kein „Mehr zeigen“.
const PAGE = 36;
const MINE = 12;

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
  const [mineOpen, setMineOpen] = useState(false);
  const scrollRef = useRef<ScrollViewInstance>(null);
  useScrollToTop(scrollRef);
  const [far, setFar] = useState(false);

  const [theme, setTheme] = useState<string | null>(null);
  const [themeSheet, setThemeSheet] = useState(false);
  const [query, setQuery] = useState('');

  // Listen alphabetisch nach Pinyin; die Suche ordnet nach Treffergüte.
  const mine = useMemo(() => myWords(cards), [cards]);
  const levelWords = useMemo(() => WORDS_ABC.filter((w) => w.level === level), [level]);
  // Suche gilt für alle Stufen (man weiß oft nicht, auf welcher ein Wort steht), sonst Stufe und Thema.
  const shownWords = useMemo(
    () => (query.trim() ? searchWords(WORDS, query) : theme ? levelWords.filter((w) => w.themes.includes(theme)) : levelWords),
    [query, theme, levelWords],
  );
  const themeTiles = useMemo(() => [
    { id: null, label: 'Alle Themen', icon: 'view-grid-outline' as const, note: `${levelWords.length} Wörter` },
    ...THEMES.map((t) => ({ id: t.id, label: t.label, icon: themeIcon(t.id), note: `${levelWords.filter((w) => w.themes.includes(t.id)).length} Wörter` }))
      .filter((t) => t.note !== '0 Wörter'),
  ], [levelWords]);
  const writtenCount = Object.keys(written).length;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }} edges={['top', 'left', 'right']}>
    <ScrollView ref={scrollRef} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets keyboardDismissMode="interactive" scrollEventThrottle={100}
      onScroll={(e) => {
        const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
        setFar(contentOffset.y > layoutMeasurement.height * 1.5);
        // Kurz vor dem Ende die nächsten Kacheln dazunehmen.
        if (contentOffset.y + layoutMeasurement.height > contentSize.height - layoutMeasurement.height && shown < shownWords.length) {
          setShown(Math.min(shownWords.length, shown + PAGE));
        }
      }}>
    <View style={{ padding: 20, paddingBottom: 48, gap: 24 }}>
      <View style={{ gap: 4 }}>
        <T variant="display">Schreiben</T>
        <T color={c.soft}>Strich für Strich, {WRITE_WITH}.</T>
      </View>

      <View style={{ backgroundColor: c.card, borderRadius: radius.l, padding: 20, gap: 10 }}>
        <Row gap={14}>
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: c.redBg, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="draw" size={28} color={c.red} />
          </View>
          <View style={{ flex: 1 }}>
            <T variant="title">Übungsrunde</T>
            <T variant="small" color={c.soft}>Sechs Wörter aus deinen Geschichten und HSK {myLevel}</T>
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
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {(mineOpen ? mine : mine.slice(0, MINE)).map((w) => <WordTile key={w.hanzi} hanzi={w.hanzi} pinyin={w.pinyin} meaning={meaningOf(w)} done={written[w.hanzi] ?? 0} />)}
          </View>
          {mine.length > MINE && (
            <Button title={mineOpen ? 'Weniger zeigen' : `Alle ${mine.length} zeigen`} kind="secondary" testID="mine-toggle" onPress={() => setMineOpen(!mineOpen)} />
          )}
        </View>
      )}

      <View style={{ gap: 10 }}>
        <T variant="heading">Wort aussuchen</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.card, borderRadius: 16, paddingLeft: 14 }}>
          <Icon name="magnify" color={c.soft} />
          <TextInput value={query} onChangeText={(t) => { setQuery(t); setShown(PAGE); }} placeholder="Suchen: 猫, mao, Katze" accessibilityLabel="Wort zum Schreiben suchen"
            placeholderTextColor={c.soft} returnKeyType="search"
            style={{ flex: 1, paddingHorizontal: 10, minHeight: 52, fontSize: 18, color: c.ink, fontFamily: font[400] }} />
          {!!query && <IconButton icon="close-circle" label="Suche löschen" color={c.soft} onPress={() => setQuery('')} />}
        </View>
        {!query.trim() && (
          <>
            <Segmented options={LEVELS.map((l) => ({ value: l as number, label: String(l), a11y: `HSK ${l}` }))} value={level}
              onChange={(l) => { setLevel(l); setShown(PAGE); }} />
            <View style={{ backgroundColor: c.card, borderRadius: radius.m, paddingHorizontal: 16 }}>
              <ListItem icon={theme ? themeIcon(theme) : 'view-grid-outline'} iconBg={c.paper} iconColor={c.red}
                title={theme ? `Thema: ${themeById(theme)?.label ?? theme}` : 'Thema: alle'} onPress={() => setThemeSheet(true)} />
            </View>
          </>
        )}
        <T variant="small" color={c.soft}>
          {query.trim() ? `${shownWords.length} Treffer in allen Stufen` : `${shownWords.length} ${shownWords.length === 1 ? 'Wort' : 'Wörter'}`}
        </T>
        {shownWords.length === 0 && (
          <EmptyState icon="magnify-close" title="Nichts gefunden" text="Versuch es mit Pinyin ohne Töne (mao) oder einem deutschen Wort." />
        )}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {shownWords.slice(0, shown).map((w) => <WordTile key={w.hanzi} hanzi={w.hanzi} pinyin={w.pinyin} meaning={meaningOf(w)} done={written[w.hanzi] ?? 0} />)}
        </View>
      </View>
      <ThemeSheet visible={themeSheet} title="Thema wählen" subtitle={`Wörter aus HSK ${level}`} tiles={themeTiles} value={theme}
        onChange={(id) => { setTheme(id); setShown(PAGE); }} onClose={() => setThemeSheet(false)} />
    </View>
    </ScrollView>
    <ToTop visible={far} onPress={() => scrollRef.current?.scrollTo({ y: 0, animated: true })} testID="write-top" />
    </SafeAreaView>
  );
}

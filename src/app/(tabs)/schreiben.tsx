// Tab „Schreiben“: eigene Übung neben Lesen und Wörtern. Hier wählt man, was man schreibt.
// Das Schreibfeld selbst ist ein eigener Bildschirm (/write): Im Tab würde ein waagrechter Strich
// sonst zum nächsten Tab wischen.
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { SectionList, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LEVELS, meaningOf, THEMES, themeById, WORDS, WORDS_ABC } from '@/lib/data';
import { chunk, columnsFor, groupByLetter } from '@/lib/letters';
import { searchWords } from '@/lib/search';
import { useApp } from '@/lib/store';
import { Button, EmptyState, Icon, IconButton, ListItem, PressableScale, Row, Segmented, T } from '@/ui/kit';
import { JUMP_FROM, LetterBar, LetterJump, useLetterJump } from '@/ui/letter-jump';
import { font, radius, useTheme, zh } from '@/ui/theme';
import type { Word } from '@/lib/types';
import { themeIcon } from '@/ui/theme-icons';
import { ThemeSheet } from '@/ui/theme-sheet';

const TILE = 92;
const GAP = 10;

type RowSection = { letter: string; count: number; data: Word[][] };

function WordTile({ hanzi, pinyin, meaning, done }: { hanzi: string; pinyin: string; meaning: string; done: number }) {
  const { c, hz } = useTheme();
  return (
    <PressableScale label={`${hanzi}, ${pinyin}, ${meaning}${done ? `, ${done} Mal geschrieben` : ''}`}
      onPress={() => router.push({ pathname: '/write', params: { w: hanzi } })}
      style={{ flex: 1, minHeight: TILE, borderRadius: 16, padding: 10, gap: 2, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' }}>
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
  // Kacheln in Reihen (die Liste rendert nur, was sichtbar ist). Spalten nach Breite.
  const [width, setWidth] = useState(360);
  const cols = columnsFor(width - 40, TILE, GAP);
  const [mineOpen, setMineOpen] = useState(false);

  const [theme, setTheme] = useState<string | null>(null);
  const [themeSheet, setThemeSheet] = useState(false);
  const [query, setQuery] = useState('');

  // Listen alphabetisch nach Pinyin; die Suche ordnet nach Treffergüte.
  const mine = useMemo(() => WORDS_ABC.filter((w) => cards[w.hanzi]), [cards]);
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

  // Abschnitte nach Anfangsbuchstabe, Springen über „A–Z“ statt „Mehr zeigen“ (Feedback 18.12.).
  // Suchtreffer nach Treffergüte, ohne Abschnitte.
  const q = query.trim();
  const sections = useMemo<RowSection[]>(() => (q
    ? (shownWords.length ? [{ letter: '', count: shownWords.length, data: chunk(shownWords, cols) }] : [])
    : groupByLetter(shownWords).map((g) => ({ letter: g.letter, count: g.data.length, data: chunk(g.data, cols) }))), [q, shownWords, cols]);
  const listRef = useRef<SectionList<Word[], RowSection>>(null);
  const jump = useLetterJump(listRef, sections, `${level}|${theme}|${q}`);
  const canJump = !q && shownWords.length >= JUMP_FROM && sections.length > 1;
  const mineCollapsed = cols * 2;
  const mineShown = mineOpen ? mine : mine.slice(0, mineCollapsed);
  const tileRow = (row: Word[], key?: string) => (
    <View key={key} style={{ flexDirection: 'row', gap: GAP, marginBottom: GAP }}>
      {row.map((w) => <WordTile key={w.hanzi} hanzi={w.hanzi} pinyin={w.pinyin} meaning={meaningOf(w)} done={written[w.hanzi] ?? 0} />)}
      {Array.from({ length: cols - row.length }, (_, k) => <View key={`leer${k}`} style={{ flex: 1 }} />)}
    </View>
  );

  const header = (
    <View style={{ gap: 24, paddingTop: 20, paddingBottom: 10 }}>
      <View style={{ gap: 4 }}>
        <T variant="display">Schreiben</T>
        <T color={c.soft}>Strich für Strich, mit Stift oder Finger.</T>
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
          <Row style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
            <T variant="heading">Deine Wörter</T>
            <T variant="small" color={c.soft}>{mine.length}</T>
          </Row>
          <View>{chunk(mineShown, cols).map((row, i) => tileRow(row, `m${i}`))}</View>
          {mine.length > mineCollapsed && (
            <Button title={mineOpen ? 'Weniger zeigen' : `Alle ${mine.length} zeigen`} kind="secondary" testID="mine-toggle" onPress={() => setMineOpen(!mineOpen)} />
          )}
        </View>
      )}

      <View style={{ gap: 10 }}>
        <T variant="heading">Wort aussuchen</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.card, borderRadius: 16, paddingLeft: 14 }}>
          <Icon name="magnify" color={c.soft} />
          <TextInput value={query} onChangeText={setQuery} placeholder="Suchen: 猫, mao, Katze" accessibilityLabel="Wort zum Schreiben suchen"
            placeholderTextColor={c.soft} returnKeyType="search"
            style={{ flex: 1, paddingHorizontal: 10, minHeight: 52, fontSize: 18, color: c.ink, fontFamily: font[400] }} />
          {!!query && <IconButton icon="close-circle" label="Suche löschen" color={c.soft} onPress={() => setQuery('')} />}
        </View>
        {!q && (
          <>
            <Segmented options={LEVELS.map((l) => ({ value: l as number, label: String(l), a11y: `HSK ${l}` }))} value={level}
              onChange={setLevel} />
            <View style={{ backgroundColor: c.card, borderRadius: radius.m, paddingHorizontal: 16 }}>
              <ListItem icon={theme ? themeIcon(theme) : 'view-grid-outline'} iconBg={c.paper} iconColor={c.red}
                title={theme ? `Thema: ${themeById(theme)?.label ?? theme}` : 'Thema: alle'} onPress={() => setThemeSheet(true)} />
            </View>
          </>
        )}
        {jump.letter
          ? <LetterBar letter={jump.letter} count={jump.shown[0]?.count ?? 0} onClear={() => jump.pick(null)} />
          : <T variant="small" color={c.soft}>{q ? `${shownWords.length} Treffer in allen Stufen` : `${shownWords.length} Wörter`}</T>}
        {shownWords.length === 0 && (
          <EmptyState icon="magnify-close" title="Nichts gefunden" text="Versuch es mit Pinyin ohne Töne (mao) oder einem deutschen Wort." />
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }} edges={['top', 'left', 'right']}>
      <SectionList
        ref={listRef}
        sections={jump.shown}
        keyExtractor={(row) => row.map((w) => w.hanzi).join('')}
        initialNumToRender={8}
        stickySectionHeadersEnabled
        keyboardShouldPersistTaps="handled"
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        {...jump.list}
        ListHeaderComponent={header}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: canJump ? 96 : 48, flexGrow: 1 }}
        ListFooterComponent={jump.letter ? (
          <View style={{ paddingTop: 16 }}>
            {jump.next
              ? <Button title={`Weiter mit ${jump.next}`} kind="secondary" testID="write-letter-next" onPress={() => jump.pick(jump.next ?? null)} />
              : <Button title="Alle Buchstaben" kind="secondary" onPress={() => jump.pick(null)} />}
          </View>
        ) : undefined}
        renderSectionHeader={({ section }) => (section.letter ? (
          <View style={{ backgroundColor: c.paper, paddingTop: 8, paddingBottom: 8 }}>
            <T variant="heading" color={c.red}>{section.letter}</T>
          </View>
        ) : null)}
        renderItem={({ item }) => tileRow(item)}
      />
      {canJump && <LetterJump id="write-jump" letters={jump.letters} current={jump.letter} onPick={jump.pick} showTop={jump.showTop} onTop={jump.onTop} />}
      <ThemeSheet visible={themeSheet} title="Thema wählen" subtitle={`Wörter aus HSK ${level}`} tiles={themeTiles} value={theme}
        onChange={setTheme} onClose={() => setThemeSheet(false)} />
    </SafeAreaView>
  );
}

import { router, useFocusEffect, useScrollToTop } from 'expo-router';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, FlatList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ALL_WORDS, LEVELS, meaningOf, myWords, THEMES, themeById, WORDS, WORDS_ABC } from '@/lib/data';
import { tally, tallyByTheme, type Tally } from '@/lib/progress';
import { searchWords } from '@/lib/search';
import { speakWord } from '@/lib/speech';
import { dueCount, wordStatus } from '@/lib/srs';
import { actions, useApp } from '@/lib/store';
import { Button, Chip, EmptyState, Icon, IconButton, PressableScale, Row, Segmented, T, ToTop, useHeaderGap, type IconName } from '@/ui/kit';
import { MAX_SCALE, useLargeText, useLayout } from '@/ui/layout';
import { SearchField } from '@/ui/search-field';
import { useTheme, zh } from '@/ui/theme';
import { themeIcon } from '@/ui/theme-icons';
import { TallyBar, TallyLegend, tallyText, type StatusFilter } from '@/ui/progress';
import { useNow } from '@/ui/use-now';
import { WordSheet } from '@/ui/word-sheet';
import type { TextToken, Word } from '@/lib/types';

const STATUS_OF = { new: 'open', learning: 'learning', known: 'known' } as const;

/** Kachel eines Themas: Symbol, Name, Wortzahl und Lernstand als schmaler Balken (wie die Einheiten-Kacheln bei HelloChinese). */
function ThemeTile({ icon, label, t, onPress }: { icon: IconName; label: string; t: Tally; onPress: () => void }) {
  const { c } = useTheme();
  const { wide } = useLayout();
  const large = useLargeText();
  const done = t.known + t.learning;
  return (
    <PressableScale onPress={onPress} label={`${label}, ${t.total} Wörter, ${tallyText(t)}`}
      style={{ width: large ? '100%' : wide ? '23%' : '47%', flexGrow: 1, minHeight: 104, borderRadius: 18, padding: 14, gap: 10, backgroundColor: c.card, justifyContent: 'space-between' }}>
      <Row gap={10} style={{ alignItems: 'flex-start' }}>
        <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.redBg, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={icon} size={20} color={c.red} />
        </View>
        <T variant="label" hyphenate style={{ flex: 1 }}>{label}</T>
      </Row>
      <View style={{ gap: 6 }}>
        <TallyBar t={t} height={6} />
        <T size={14} color={c.soft}>{done ? `${done} von ${t.total} gelernt` : `${t.total} Wörter`}</T>
      </View>
    </PressableScale>
  );
}

export default function Words() {
  const { c, hz } = useTheme();
  const large = useLargeText();
  const { wide } = useLayout();
  const headerGap = useHeaderGap();
  const myLevel = useApp((s) => s.settings.level) ?? 1;
  const cards = useApp((s) => s.cards);
  const starred = useApp((s) => s.starred);
  const [level, setLevel] = useState<number | 'mine'>(myLevel);
  // Ändert sich die Stufe unter „Ich“, folgt die Liste (der Tab bleibt sonst mit der alten Stufe stehen).
  const [seenLevel, setSeenLevel] = useState(myLevel);
  if (seenLevel !== myLevel) { setSeenLevel(myLevel); setLevel(myLevel); }
  // Übersicht (Stand + Themen-Kacheln) oder Liste. Liste bei Thema, „Alle Wörter“, Statusfilter, Suche oder „Meine“.
  const [theme, setTheme] = useState<string | null>(null);
  const [browseAll, setBrowseAll] = useState(false);
  const [status, setStatus] = useState<StatusFilter>('all');
  const [typed, setQuery] = useState('');
  // Der Buchstabe steht sofort im Feld, die Liste darf einen Moment später folgen. Beim schnellen Tippen fällt ein Zwischenstand einfach aus.
  const query = useDeferredValue(typed);
  const [sheet, setSheet] = useState<TextToken | null>(null);
  const now = useNow();
  const due = dueCount(cards, now);
  const q = query.trim().toLowerCase();
  const listMode = level === 'mine' || !!q || !!theme || browseAll || status !== 'all';
  // Beim Wechsel zwischen Übersicht und Liste oben anfangen, sonst steht man mitten in der neuen Liste.
  const listRef = useRef<FlatList<Word>>(null);
  useEffect(() => { listRef.current?.scrollToOffset({ offset: 0, animated: false }); }, [listMode, theme, browseAll, level]);
  // Lange Liste wie bei den großen Apps: einfach scrollen (lädt von selbst), Tab „Wörter“ nochmal antippen
  // oder der Pfeil unten rechts bringt nach oben.
  useScrollToTop(listRef);
  const [far, setFar] = useState(false);
  // Stößt die Liste am Ende an: Wer im Browser scrollt, bevor die ersten Zeilen vermessen sind, sähe sonst manchmal nur
  // rund 20 Wörter, weil react-native-web dann nichts mehr nachlädt.
  const [atEnd, setAtEnd] = useState(false);

  // Stufe wechseln: Thema behalten, wenn es auf der neuen Stufe Wörter hat, sonst zur Übersicht.
  // „Meine“ hat keine Themen-Übersicht, darum dort Thema und „Alle Wörter“ zurücksetzen.
  const chooseLevel = (l: number | 'mine') => {
    if (l === 'mine' || (theme && !WORDS.some((w) => w.level === l && w.themes.includes(theme)))) { setTheme(null); setBrowseAll(false); }
    setLevel(l);
  };

  const backToOverview = useCallback(() => {
    setTheme(null); setBrowseAll(false); setStatus('all'); setQuery('');
    if (level === 'mine') setLevel(myLevel);
  }, [level, myLevel]);

  // Android-Zurück führt aus der Liste zurück zur Übersicht, statt die App zu verlassen.
  useFocusEffect(useCallback(() => {
    if (!listMode) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { backToOverview(); return true; });
    return () => sub.remove();
  }, [listMode, backToOverview]));

  // Alphabetisch nach Pinyin (Feedback #95). Die Suche ordnet danach nach Treffergüte.
  const levelWords = useMemo(
    () => (level === 'mine' ? myWords(cards) : WORDS_ABC.filter((w) => w.level === level)),
    [level, cards],
  );
  const levelTally = useMemo(() => tally(levelWords, cards), [levelWords, cards]);
  const themeTally = useMemo(() => tallyByTheme(levelWords, cards), [levelWords, cards]);
  // „Meine“ zeigt immer alle eigenen Wörter, ohne verstecktes Thema von vorher.
  const scope = useMemo(() => (theme && level !== 'mine' ? levelWords.filter((w) => w.themes.includes(theme)) : levelWords), [levelWords, theme, level]);
  const scopeTally = theme && level !== 'mine' ? (themeTally[theme] ?? levelTally) : levelTally;

  // Suche ohne gewähltes Thema gilt für alle Stufen, wie in „Schreiben“: Man weiß oft nicht, wo ein Wort steht.
  const everywhere = !!q && level !== 'mine' && !theme && !browseAll && status === 'all';
  const list = useMemo(() => {
    if (!listMode) return [];
    if (everywhere) return searchWords(ALL_WORDS, query);
    const byStatus = status === 'all' ? scope : scope.filter((w) => STATUS_OF[wordStatus(cards[w.hanzi])] === status);
    return q ? searchWords(byStatus, query) : byStatus;
  }, [listMode, everywhere, scope, status, q, query, cards]);

  const levelName = level === 'mine' ? 'Meine Wörter' : `HSK ${level}`;
  const scopeName = level === 'mine' ? 'Meine Wörter' : theme ? themeById(theme)?.label ?? '' : `Alle Wörter HSK ${level}`;

  const top = (
    <View style={{ gap: 12, paddingTop: 16 }}>
      <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap', paddingRight: headerGap }}>
        <T variant="display">Wörter</T>
        {due > 0 && <Button title={`${due} wiederholen`} icon="cards-outline" onPress={() => router.push('/review')} style={{ minHeight: 52 }} />}
      </Row>
      {/* Am Laptop stehen Suche und Stufe nebeneinander. */}
      <View style={wide ? { flexDirection: 'row', alignItems: 'flex-end', gap: 24 } : { gap: 12 }}>
      <SearchField value={typed} onChange={setQuery} label="Wörter suchen" style={wide && { flex: 1 }} />
      <View style={[{ gap: 6 }, wide && { flex: 1 }]}>
        <Row apart>
          <T variant="small" color={c.soft}>HSK-Stufe</T>
          <Chip icon={level === 'mine' ? 'star' : 'star-outline'} label={`Meine (${Object.keys(cards).length})`} active={level === 'mine'}
            onPress={() => (level === 'mine' ? backToOverview() : chooseLevel('mine'))} />
        </Row>
        <Segmented options={LEVELS.map((l) => ({ value: l as number | 'mine', label: String(l), a11y: `HSK ${l}` }))} value={level}
          onChange={chooseLevel} />
      </View>
      </View>
    </View>
  );

  const overview = (
    <View style={{ gap: 14, paddingTop: 8 }}>
      <View style={{ backgroundColor: c.card, borderRadius: 20, padding: 16, gap: 12 }}>
        <Row apart style={{ alignItems: 'baseline' }}>
          <T variant="title">Dein Stand</T>
          <T variant="small" color={c.soft}>{levelTally.total} Wörter in {levelName}</T>
        </Row>
        <TallyBar t={levelTally} height={10} />
        <View style={{ marginHorizontal: -10, marginBottom: -6 }}><TallyLegend t={levelTally} value={status} onChange={setStatus} /></View>
      </View>
      <T variant="heading" style={{ marginTop: 4 }}>Themen</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <ThemeTile icon="view-grid-outline" label="Alle Wörter" t={levelTally} onPress={() => setBrowseAll(true)} />
        {THEMES.filter((t) => themeTally[t.id]?.total).map((t) => (
          <ThemeTile key={t.id} icon={themeIcon(t.id)} label={t.label} t={themeTally[t.id]} onPress={() => setTheme(t.id)} />
        ))}
      </View>
    </View>
  );

  const listHead = (
    <View style={{ gap: 10, paddingTop: 8, paddingBottom: 4 }}>
      {level !== 'mine' && (
        <Row gap={4} style={{ marginLeft: -8 }}>
          <IconButton icon="arrow-left" label="Zurück zur Übersicht" onPress={backToOverview} />
          {theme && <Icon name={themeIcon(theme)} size={22} color={c.red} />}
          <T variant="title" lines={large ? undefined : 1} style={{ flex: 1 }}>{everywhere ? 'Suche in allen Stufen' : scopeName}</T>
        </Row>
      )}
      {!q && <TallyBar t={scopeTally} height={8} />}
      {!q && <TallyLegend t={scopeTally} value={status} onChange={setStatus} />}
      <T variant="small" color={c.soft}>{list.length} {list.length === 1 ? 'Wort' : 'Wörter'}</T>
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }} edges={['top', 'left', 'right']}>
      <FlatList
        ref={listRef}
        data={list}
        keyExtractor={(w) => w.hanzi + w.pinyin}
        initialNumToRender={20}
        windowSize={9}
        scrollEventThrottle={100}
        extraData={atEnd}
        onScroll={(e) => {
          const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
          setFar(contentOffset.y > layoutMeasurement.height * 1.5);
          setAtEnd(contentOffset.y + layoutMeasurement.height > contentSize.height - 100);
        }}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="interactive"
        ListHeaderComponent={<View style={{ gap: 4 }}>{top}{listMode ? listHead : overview}</View>}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, flexGrow: 1 }}
        ListEmptyComponent={!listMode ? undefined : level === 'mine' && !query
          ? <EmptyState icon="star-outline" title="Noch keine eigenen Wörter" text="Tippe auf den Stern bei einem Wort. Es landet dann in „Meine“ und in der Wiederholung. Nach jedem Siegel kommen die neuen Wörter der Geschichte dazu." />
          : status !== 'all' && !query
            ? <EmptyState icon="check-circle-outline" title="Hier ist gerade nichts" text="In dieser Auswahl gibt es keine Wörter mit diesem Stand. Tippe den Filter noch einmal an, um alle zu sehen." />
            : <EmptyState icon="magnify-close" title="Nichts gefunden" text="Versuch es mit Pinyin ohne Töne (z. B. mao) oder einem deutschen Wort." />}
        renderItem={({ item: w }) => {
          const st = wordStatus(cards[w.hanzi]);
          const star = starred.includes(w.hanzi);
          // Bei großer Schrift untereinander: Neben drei Zeichen bliebe für die Bedeutung kaum ein Wort je Zeile.
          const hanzi = <Text maxFontSizeMultiplier={MAX_SCALE} style={{ fontSize: hz(26), lineHeight: hz(36), color: c.ink, minWidth: 64, fontFamily: zh[500] }}>{w.hanzi}</Text>;
          const note = st !== 'new' && (st === 'known' ? 'sicher' : 'am Lernen');
          const badge = note && (
            <View style={{ alignSelf: large ? 'flex-start' : undefined, backgroundColor: st === 'known' ? c.jadeBg : c.goldBg, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 }}>
              <T size={13} weight="700" color={st === 'known' ? c.jade : c.gold}>{note}</T>
            </View>
          );
          const hsk = everywhere && w.level > 0 && `HSK ${w.level}`;
          // Der Stern steht neben der Taste und nicht darin: Eine Taste in einer Taste erreicht die Vorlesefunktion auf dem iPhone nicht.
          return (
            <Row gap={14} style={{ borderBottomWidth: 1, borderBottomColor: c.line }}>
              <PressableScale onPress={() => { speakWord(w.hanzi); setSheet({ w: w.hanzi, p: w.pinyin, l: w.level }); }}
                label={[w.hanzi, w.pinyin, hsk, meaningOf(w), note].filter(Boolean).join(', ')}
                style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, minHeight: 72 }}>
                {!large && hanzi}
                <View style={{ flex: 1 }}>
                  <Row gap={8} style={large && { flexWrap: 'wrap', rowGap: 0 }}>
                    {large && hanzi}
                    <T variant="label" color={c.red}>{w.pinyin}</T>
                    {hsk && <T size={14} color={c.soft}>{hsk}</T>}
                  </Row>
                  <T variant="small" color={c.soft} lines={large ? 4 : 2}>{meaningOf(w)}</T>
                  {large && badge}
                </View>
                {!large && badge}
              </PressableScale>
              <IconButton icon={star ? 'star' : 'star-outline'} label={star ? 'Nicht mehr merken' : 'Merken'} color={star ? c.red : c.soft}
                onPress={() => actions.toggleStar(w.hanzi)} />
            </Row>
          );
        }}
      />
      <ToTop visible={far && listMode} onPress={() => listRef.current?.scrollToOffset({ offset: 0, animated: true })} testID="words-top" />
      <WordSheet token={sheet} onClose={() => setSheet(null)} />
    </SafeAreaView>
  );
}

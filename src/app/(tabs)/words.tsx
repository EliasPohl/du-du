import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, SectionList, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LEVELS, meaningOf, THEMES, themeById, WORDS, WORDS_ABC } from '@/lib/data';
import { groupByLetter, type LetterSection } from '@/lib/letters';
import { tally, tallyByTheme, type Tally } from '@/lib/progress';
import { searchWords } from '@/lib/search';
import { speakWord } from '@/lib/speech';
import { dueCards, wordStatus } from '@/lib/srs';
import { actions, useApp } from '@/lib/store';
import { Button, Chip, EmptyState, Icon, IconButton, PressableScale, Row, Segmented, T, type IconName } from '@/ui/kit';
import { font, useTheme, zh } from '@/ui/theme';
import { themeIcon } from '@/ui/theme-icons';
import { JUMP_FROM, LetterBar, LetterJump, useLetterJump } from '@/ui/letter-jump';
import { TallyBar, TallyLegend, tallyText, type StatusFilter } from '@/ui/progress';
import { WordSheet } from '@/ui/word-sheet';
import type { TextToken, Word } from '@/lib/types';

const STATUS_OF = { new: 'open', learning: 'learning', known: 'known' } as const;

/** Kachel eines Themas: Symbol, Name, Wortzahl und Lernstand als schmaler Balken (wie die Einheiten-Kacheln bei HelloChinese). */
function ThemeTile({ icon, label, t, onPress }: { icon: IconName; label: string; t: Tally; onPress: () => void }) {
  const { c } = useTheme();
  const done = t.known + t.learning;
  return (
    <PressableScale onPress={onPress} label={`${label}, ${t.total} Wörter, ${tallyText(t)}`}
      style={{ width: '47%', flexGrow: 1, minHeight: 104, borderRadius: 18, padding: 14, gap: 10, backgroundColor: c.card, justifyContent: 'space-between' }}>
      <Row gap={10} style={{ alignItems: 'flex-start' }}>
        <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.redBg, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={icon} size={20} color={c.red} />
        </View>
        <T variant="label" lines={2} style={{ flex: 1 }}>{label}</T>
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
  const [query, setQuery] = useState('');
  const [sheet, setSheet] = useState<TextToken | null>(null);
  const due = dueCards(Object.values(cards)).length;
  const q = query.trim().toLowerCase();
  const listMode = level === 'mine' || !!q || !!theme || browseAll || status !== 'all';
  // Beim Wechsel zwischen Übersicht und Liste oben anfangen, sonst steht man mitten in der neuen Liste.
  const listRef = useRef<SectionList<Word, LetterSection<Word>>>(null);
  useEffect(() => { listRef.current?.getScrollResponder()?.scrollTo({ y: 0, animated: false }); }, [listMode, theme, browseAll, level]);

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
    () => WORDS_ABC.filter((w) => (level === 'mine' ? !!cards[w.hanzi] : w.level === level)),
    [level, cards],
  );
  const levelTally = useMemo(() => tally(levelWords, cards), [levelWords, cards]);
  const themeTally = useMemo(() => tallyByTheme(levelWords, cards), [levelWords, cards]);
  // „Meine“ zeigt immer alle eigenen Wörter, ohne verstecktes Thema von vorher.
  const scope = useMemo(() => (theme && level !== 'mine' ? levelWords.filter((w) => w.themes.includes(theme)) : levelWords), [levelWords, theme, level]);
  const scopeTally = theme && level !== 'mine' ? (themeTally[theme] ?? levelTally) : levelTally;

  const list = useMemo(() => {
    if (!listMode) return [];
    const byStatus = status === 'all' ? scope : scope.filter((w) => STATUS_OF[wordStatus(cards[w.hanzi])] === status);
    return q ? searchWords(byStatus, query) : byStatus;
  }, [listMode, scope, status, q, query, cards]);

  // Abschnitte nach Anfangsbuchstabe (wie im Adressbuch), mit Springen über „A–Z“ (Feedback 18.12.).
  // Suchtreffer stehen nach Treffergüte, darum dort ohne Abschnitte.
  const sections = useMemo<LetterSection<Word>[]>(() => (q ? (list.length ? [{ letter: '', data: list }] : []) : groupByLetter(list)), [list, q]);
  const jump = useLetterJump(listRef, sections, `${level}|${theme}|${browseAll}|${status}|${q}`);
  const canJump = listMode && !q && list.length >= JUMP_FROM && sections.length > 1;

  const levelName = level === 'mine' ? 'Meine Wörter' : `HSK ${level}`;
  const scopeName = level === 'mine' ? 'Meine Wörter' : theme ? themeById(theme)?.label ?? '' : `Alle Wörter HSK ${level}`;

  const top = (
    <View style={{ gap: 12, paddingTop: 16 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="display">Wörter</T>
        {due > 0 && <Button title={`${due} wiederholen`} icon="cards-outline" onPress={() => router.push('/review')} style={{ minHeight: 52 }} />}
      </Row>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.card, borderRadius: 16, paddingLeft: 14 }}>
        <Icon name="magnify" color={c.soft} />
        <TextInput value={query} onChangeText={setQuery} placeholder="Suchen: 猫, mao, Katze" accessibilityLabel="Wörter suchen"
          placeholderTextColor={c.soft} returnKeyType="search"
          style={{ flex: 1, paddingHorizontal: 10, minHeight: 52, fontSize: 18, color: c.ink, fontFamily: font[400] }} />
        {!!query && <IconButton icon="close-circle" label="Suche löschen" color={c.soft} onPress={() => setQuery('')} />}
      </View>
      <View style={{ gap: 6 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T variant="small" color={c.soft}>HSK-Stufe</T>
          <Chip icon={level === 'mine' ? 'star' : 'star-outline'} label={`Meine (${Object.keys(cards).length})`} active={level === 'mine'}
            onPress={() => (level === 'mine' ? backToOverview() : chooseLevel('mine'))} />
        </Row>
        <Segmented options={LEVELS.map((l) => ({ value: l as number | 'mine', label: String(l), a11y: `HSK ${l}` }))} value={level}
          onChange={chooseLevel} />
      </View>
    </View>
  );

  const overview = (
    <View style={{ gap: 14, paddingTop: 8 }}>
      <View style={{ backgroundColor: c.card, borderRadius: 20, padding: 16, gap: 12 }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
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
          <T variant="title" lines={1} style={{ flex: 1 }}>{q && !theme && !browseAll ? `Suche in HSK ${level}` : scopeName}</T>
        </Row>
      )}
      {!q && <TallyBar t={scopeTally} height={8} />}
      {!q && <TallyLegend t={scopeTally} value={status} onChange={setStatus} />}
      {jump.letter
        ? <LetterBar letter={jump.letter} count={jump.shown[0]?.data.length ?? 0} onClear={() => jump.pick(null)} />
        : <T variant="small" color={c.soft}>{list.length} Wörter</T>}
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }} edges={['top', 'left', 'right']}>
      <SectionList
        ref={listRef}
        sections={jump.shown}
        keyExtractor={(w) => w.hanzi + w.pinyin}
        initialNumToRender={20}
        stickySectionHeadersEnabled
        {...jump.list}
        ListFooterComponent={jump.letter ? (
          <View style={{ paddingTop: 16 }}>
            {jump.next
              ? <Button title={`Weiter mit ${jump.next}`} kind="secondary" testID="letter-next" onPress={() => jump.pick(jump.next ?? null)} />
              : <Button title="Alle Buchstaben" kind="secondary" onPress={() => jump.pick(null)} />}
          </View>
        ) : undefined}
        renderSectionHeader={({ section }) => (section.letter ? (
          <View style={{ backgroundColor: c.paper, paddingTop: 14, paddingBottom: 4, borderBottomWidth: 1, borderBottomColor: c.line }}>
            <T variant="heading" color={c.red}>{section.letter}</T>
          </View>
        ) : null)}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={<View style={{ gap: 4 }}>{top}{listMode ? listHead : overview}</View>}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: canJump ? 96 : 24, flexGrow: 1 }}
        ListEmptyComponent={!listMode ? undefined : level === 'mine' && !query
          ? <EmptyState icon="star-outline" title="Noch keine eigenen Wörter" text="Tippe auf den Stern bei einem Wort. Es landet dann in „Meine“ und in der Wiederholung. Nach jedem Siegel kommen die neuen Wörter der Geschichte dazu." />
          : status !== 'all' && !query
            ? <EmptyState icon="check-circle-outline" title="Hier ist gerade nichts" text="In dieser Auswahl gibt es keine Wörter mit diesem Stand. Tippe den Filter noch einmal an, um alle zu sehen." />
            : <EmptyState icon="magnify-close" title="Nichts gefunden" text="Versuch es mit Pinyin ohne Töne (z. B. mao) oder einem deutschen Wort." />}
        renderItem={({ item: w }) => {
          const st = wordStatus(cards[w.hanzi]);
          const star = starred.includes(w.hanzi);
          return (
            <PressableScale onPress={() => { speakWord(w.hanzi); setSheet({ w: w.hanzi, p: w.pinyin, l: w.level }); }} label={`${w.hanzi}, ${w.pinyin}, ${meaningOf(w)}`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, minHeight: 72, borderBottomWidth: 1, borderBottomColor: c.line }}>
              <Text style={{ fontSize: hz(26), lineHeight: hz(36), color: c.ink, minWidth: 64, fontFamily: zh[500] }}>{w.hanzi}</Text>
              <View style={{ flex: 1 }}>
                <T variant="label" color={c.red}>{w.pinyin}</T>
                <T variant="small" color={c.soft} lines={2}>{meaningOf(w)}</T>
              </View>
              {st !== 'new' && (
                <View style={{ backgroundColor: st === 'known' ? c.jadeBg : c.goldBg, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 }}>
                  <T size={13} weight="700" color={st === 'known' ? c.jade : c.gold}>{st === 'known' ? 'sicher' : 'am Lernen'}</T>
                </View>
              )}
              <IconButton icon={star ? 'star' : 'star-outline'} label={star ? 'Nicht mehr merken' : 'Merken'} color={star ? c.red : c.soft}
                onPress={() => actions.toggleStar(w.hanzi)} />
            </PressableScale>
          );
        }}
      />
      {canJump && <LetterJump letters={jump.letters} current={jump.letter} onPick={jump.pick} showTop={jump.showTop} onTop={jump.onTop} />}
      <WordSheet token={sheet} onClose={() => setSheet(null)} />
    </SafeAreaView>
  );
}

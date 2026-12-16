import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LEVELS, meaningOf, THEMES, WORDS } from '@/lib/data';
import { speakWord } from '@/lib/speech';
import { dueCards, wordStatus } from '@/lib/srs';
import { actions, useApp } from '@/lib/store';
import { Button, Chip, EmptyState, Icon, IconButton, PressableScale, Row, T } from '@/ui/kit';
import { font, useTheme, zh } from '@/ui/theme';
import { themeIcon } from '@/ui/theme-icons';
import { WordSheet } from '@/ui/word-sheet';
import type { TextToken } from '@/lib/types';

export default function Words() {
  const { c, hz } = useTheme();
  const myLevel = useApp((s) => s.settings.level) ?? 1;
  const cards = useApp((s) => s.cards);
  const starred = useApp((s) => s.starred);
  const [level, setLevel] = useState<number | 'mine'>(myLevel);
  const [theme, setTheme] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [sheet, setSheet] = useState<TextToken | null>(null);
  const due = dueCards(Object.values(cards)).length;

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WORDS.filter((w) => {
      if (level === 'mine') { if (!cards[w.hanzi]) return false; }
      else if (w.level !== level) return false;
      if (theme && !w.themes.includes(theme)) return false;
      if (!q) return true;
      const plain = w.pinyin.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s/g, '');
      return w.hanzi.includes(q) || plain.includes(q.replace(/\s/g, '')) || w.de.toLowerCase().includes(q) || w.meaning.toLowerCase().includes(q);
    });
  }, [level, theme, query, cards]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }} edges={['top', 'left', 'right']}>
      <View style={{ padding: 16, gap: 12 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T variant="display">Wörter</T>
          {due > 0 && <Button title={`${due} wiederholen`} icon="cards-outline" onPress={() => router.push('/review')} style={{ minHeight: 52 }} />}
        </Row>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.card, borderRadius: 16, paddingLeft: 14 }}>
          <Icon name="magnify" color={c.soft} />
          <TextInput value={query} onChangeText={setQuery} placeholder="Suchen: 猫, mao oder Katze" accessibilityLabel="Wörter suchen"
            placeholderTextColor={c.soft} returnKeyType="search"
            style={{ flex: 1, paddingHorizontal: 10, minHeight: 52, fontSize: 18, color: c.ink, fontFamily: font[400] }} />
          {!!query && <IconButton icon="close-circle" label="Suche löschen" color={c.soft} onPress={() => setQuery('')} />}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <Chip icon="star-outline" label={`Meine (${Object.keys(cards).length})`} active={level === 'mine'} onPress={() => setLevel('mine')} />
          {LEVELS.map((l) => <Chip key={l} label={`HSK ${l}`} active={level === l} onPress={() => setLevel(l)} />)}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <Chip label="Alle Themen" active={!theme} onPress={() => setTheme(null)} />
          {THEMES.map((t) => <Chip key={t.id} icon={themeIcon(t.id)} label={t.label} active={theme === t.id} onPress={() => setTheme(t.id)} />)}
        </ScrollView>
        <T variant="small" color={c.soft}>{list.length} Wörter. Antippen zum Anhören.</T>
      </View>
      <FlatList
        data={list}
        keyExtractor={(w) => w.hanzi + w.pinyin}
        initialNumToRender={20}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, flexGrow: 1 }}
        ListEmptyComponent={level === 'mine' && !query
          ? <EmptyState icon="star-outline" title="Noch keine eigenen Wörter" text="Tippe auf den Stern bei einem Wort. Es landet dann in „Meine“ und in der Wiederholung. Nach jedem Siegel kommen die neuen Wörter der Geschichte dazu." />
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
                  <T size={13} weight="700" color={st === 'known' ? c.jade : c.gold}>{st === 'known' ? 'bekannt' : 'lernt'}</T>
                </View>
              )}
              <IconButton icon={star ? 'star' : 'star-outline'} label={star ? 'Nicht mehr merken' : 'Merken'} color={star ? c.red : c.soft}
                onPress={() => actions.toggleStar(w.hanzi)} />
            </PressableScale>
          );
        }}
      />
      <WordSheet token={sheet} onClose={() => setSheet(null)} />
    </SafeAreaView>
  );
}

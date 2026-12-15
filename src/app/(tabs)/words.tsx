import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LEVELS, meaningOf, THEMES, WORDS } from '@/lib/data';
import { speak } from '@/lib/speech';
import { dueCards, wordStatus } from '@/lib/srs';
import { actions, useApp } from '@/lib/store';
import { Button, Chip, Row, T, tap } from '@/ui/kit';
import { useTheme } from '@/ui/theme';

export default function Words() {
  const { c, hz } = useTheme();
  const myLevel = useApp((s) => s.settings.level) ?? 1;
  const cards = useApp((s) => s.cards);
  const starred = useApp((s) => s.starred);
  const [level, setLevel] = useState<number | 'mine'>(myLevel);
  const [theme, setTheme] = useState<string | null>(null);
  const [query, setQuery] = useState('');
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
          <T size={28} weight="800">Wörter</T>
          <Button title={due ? `${due} wiederholen` : 'Wiederholen'} kind={due ? 'primary' : 'secondary'}
            disabled={!due} onPress={() => router.push('/review')} style={{ minHeight: 48 }} />
        </Row>
        <TextInput value={query} onChangeText={setQuery} placeholder="Suchen: 猫, mao oder Katze"
          placeholderTextColor={c.soft}
          style={{ backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: 16, paddingHorizontal: 16,
            minHeight: 48, fontSize: 17, color: c.ink }} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <Chip label={`Meine (${Object.keys(cards).length})`} active={level === 'mine'} onPress={() => setLevel('mine')} />
          {LEVELS.map((l) => <Chip key={l} label={`HSK ${l}`} active={level === l} onPress={() => setLevel(l)} />)}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <Chip label="Alle Themen" active={!theme} onPress={() => setTheme(null)} />
          {THEMES.map((t) => <Chip key={t.id} label={`${t.icon} ${t.label}`} active={theme === t.id} onPress={() => setTheme(t.id)} />)}
        </ScrollView>
        <T size={14} color={c.soft}>{list.length} Wörter · antippen zum Anhören</T>
      </View>
      <FlatList
        data={list}
        keyExtractor={(w) => w.hanzi + w.pinyin}
        initialNumToRender={20}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
        renderItem={({ item: w }) => {
          const st = wordStatus(cards[w.hanzi]);
          const star = starred.includes(w.hanzi);
          return (
            <Pressable onPress={() => { tap(); speak(w.hanzi, { rate: 0.7 }); }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: c.line }}>
              <Text style={{ fontSize: hz(26), color: c.ink, minWidth: 64 }}>{w.hanzi}</Text>
              <View style={{ flex: 1 }}>
                <T size={16} weight="600" color={c.red}>{w.pinyin}</T>
                <Text numberOfLines={2} style={{ fontSize: 15, color: c.soft }}>{meaningOf(w)}</Text>
              </View>
              {st !== 'new' && <T size={12} color={st === 'known' ? c.jade : c.gold}>{st === 'known' ? 'bekannt' : 'lernt'}</T>}
              <Pressable hitSlop={12} onPress={() => { tap(); actions.toggleStar(w.hanzi); }}>
                <Text style={{ fontSize: 24, color: star ? c.red : c.soft }}>{star ? '★' : '☆'}</Text>
              </Pressable>
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}

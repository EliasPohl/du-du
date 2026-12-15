import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { TEXTS, themeById } from '@/lib/data';
import { currentStreak, dayKey } from '@/lib/days';
import { dueCards } from '@/lib/srs';
import { useApp } from '@/lib/store';
import { pickNextText } from '@/lib/textbank';
import { Button, Card, Chip, Row, Screen, T } from '@/ui/kit';
import { useTheme } from '@/ui/theme';

function greeting() {
  const h = new Date().getHours();
  return h < 11 ? '早上好！' : h < 18 ? '你好！' : '晚上好！';
}

export default function Home() {
  const { c } = useTheme();
  const level = useApp((s) => s.settings.level) ?? 1;
  const goal = useApp((s) => s.settings.dailyGoalMin);
  const progress = useApp((s) => s.progress);
  const cards = useApp((s) => s.cards);
  const [theme, setTheme] = useState<string | null>(null);

  const read = useMemo(() => new Set(progress.readTexts), [progress.readTexts]);
  const next = pickNextText(TEXTS, { level, read, theme });
  const due = dueCards(Object.values(cards)).length;
  const minutes = progress.minutesByDay[dayKey()] ?? 0;
  const streak = currentStreak(progress.streak, progress.lastDay);
  const themes = [...new Set(TEXTS.filter((t) => t.level <= level).map((t) => t.theme))];

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <T size={30} weight="800">{greeting()}</T>
        <View style={{ backgroundColor: c.goldBg, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16 }}>
          <T size={17} weight="800" color={c.gold}>🔥 {streak} {streak === 1 ? 'Tag' : 'Tage'}</T>
        </View>
      </Row>

      <View>
        <T size={15} color={c.soft}>Heute {Math.min(minutes, goal)} von {goal} Minuten</T>
        <View style={{ height: 10, borderRadius: 5, backgroundColor: c.line, marginTop: 6, overflow: 'hidden' }}>
          <View style={{ width: `${Math.min(100, (minutes / goal) * 100)}%`, height: '100%', backgroundColor: c.jade }} />
        </View>
      </View>

      {next && (
        <View style={{ backgroundColor: c.red, borderRadius: 28, padding: 22, gap: 6 }}>
          <T size={15} weight="700" color={c.onRed}>HEUTIGE LEKTION · HSK {next.level}</T>
          <T size={34} weight="700" color={c.onRed}>{next.title.zh.replace(/ /g, '')}</T>
          <T size={17} color={c.onRed}>{next.title.de} · {themeById(next.theme)?.label}</T>
          <View style={{ height: 10 }} />
          <Button title="Lektion starten" kind="light" onPress={() => router.push(`/lesson/${next.id}`)} />
        </View>
      )}

      {due > 0 && (
        <Card onPress={() => router.push('/review')}>
          <Row>
            <T size={30}>🃏</T>
            <View style={{ flex: 1 }}>
              <T size={18} weight="700">{due} {due === 1 ? 'Wort' : 'Wörter'} wiederholen</T>
              <T size={15} color={c.soft}>Dauert etwa {Math.max(1, Math.round(due / 6))} Minuten</T>
            </View>
            <T size={22} color={c.soft}>›</T>
          </Row>
        </Card>
      )}

      <T size={15} weight="700" color={c.soft}>Lieber ein bestimmtes Thema?</T>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        <Chip label="Egal" active={!theme} onPress={() => setTheme(null)} />
        {themes.map((t) => <Chip key={t} label={themeById(t)?.label ?? t} active={theme === t} onPress={() => setTheme(t)} />)}
      </ScrollView>
      <T size={14} color={c.soft}>{progress.readTexts.length} Texte gelesen · {progress.spokenSentences} Sätze nachgesprochen</T>
    </Screen>
  );
}

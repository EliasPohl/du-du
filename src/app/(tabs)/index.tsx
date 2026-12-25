import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { sealChar, TEXTS, themeById } from '@/lib/data';
import { currentStreak, dayKey } from '@/lib/days';
import { dueCount } from '@/lib/srs';
import { useApp } from '@/lib/store';
import { pickNextText, seededRandom, shuffleText, textThemes } from '@/lib/textbank';
import type { ReadingText } from '@/lib/types';
import { Button, Columns, Hz, Icon, ListItem, PressableScale, ProgressBar, Row, Screen, Seal, T, useHeaderGap } from '@/ui/kit';
import { WRITE_WITH } from '@/ui/layout';
import { radius, useTheme } from '@/ui/theme';
import { themeIcon } from '@/ui/theme-icons';
import { useNow } from '@/ui/use-now';
import { StorySheet } from '@/ui/theme-sheet';

function greeting(now: Date) {
  const h = now.getHours();
  return h >= 4 && h < 11 ? { zh: '早上好', de: 'Guten Morgen' } : h >= 11 && h < 18 ? { zh: '你好', de: 'Schön, dass du da bist' } : { zh: '晚上好', de: 'Guten Abend' };
}

const minutesFor = (t: ReadingText) => Math.max(2, Math.round(t.sentences.length * 0.6));
const preview = (t: ReadingText) => t.sentences.slice(0, 2).map((s) => s.words.map((w) => w.w).join('')).join('');

export default function Home() {
  const { c } = useTheme();
  const headerGap = useHeaderGap();
  const now = useNow();
  const today = dayKey(now);
  const level = useApp((s) => s.settings.level) ?? 1;
  const goal = useApp((s) => s.settings.dailyGoalMin);
  const progress = useApp((s) => s.progress);
  const cards = useApp((s) => s.cards);
  const [chosenTheme, setTheme] = useState<string | null>(null);
  // Mit „Zufällig“ gezogene Geschichte. Gilt, bis Stufe oder Lesestand sich ändern.
  const [drawn, setDrawn] = useState<{ text: ReadingText; level: number; read: ReadonlySet<string> } | null>(null);
  const [shown, setShown] = useState<string[]>([]);
  const [themeSheet, setThemeSheet] = useState(false);

  const read = useMemo(() => new Set(progress.readTexts), [progress.readTexts]);
  // Nur Themen der eigenen Stufe. Ein Thema einer anderen Stufe (nach Stufenwechsel) gilt nicht mehr.
  const themes = useMemo(() => textThemes(TEXTS, level, read), [level, read]);
  const theme = chosenTheme && themes.some((t) => t.id === chosenTheme) ? chosenTheme : null;
  // Fester Zufall je Tag, Stufe, Thema und Lesestand: Die Lektion wechselt nicht bei jedem Neuzeichnen.
  const suggested = useMemo(
    () => pickNextText(TEXTS, { level, read, theme, random: seededRandom(`${today}|${level}|${theme ?? '-'}|${read.size}`) }),
    [level, read, theme, today],
  );
  const next = drawn && drawn.level === level && drawn.read === read ? drawn.text : suggested;
  // Jedes Antippen von „Zufällig“ (aus allen oder aus einem Thema) bringt eine andere Geschichte.
  const shuffle = (id: string | null) => {
    const seen = next ? [...shown.filter((x) => x !== next.id), next.id] : shown;
    const text = shuffleText(TEXTS, { level, read, theme: id, shown: seen });
    setTheme(id);
    setShown(seen);
    setDrawn(text && { text, level, read });
  };
  const due = dueCount(cards, now);
  const minutes = Math.floor(progress.minutesByDay[today] ?? 0);
  const streak = currentStreak(progress.streak, progress.lastDay, today);
  const atLevel = TEXTS.filter((t) => t.level === level);
  const readAtLevel = atLevel.filter((t) => read.has(t.id)).length;
  const g = greeting(now);
  const reviewMin = Math.max(1, Math.round(due / 6));
  const goalDone = minutes >= goal;

  return (
    <Screen>
      {/* Kopf: Gruß in Schriftzeichen, darunter Tagesziel als feine Linie */}
      <Animated.View entering={FadeIn.duration(400)} style={{ gap: 14 }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start', paddingRight: headerGap }}>
          <View style={{ flex: 1 }}>
            <Hz size={40} bold>{g.zh}</Hz>
            <T color={c.soft}>{g.de}</T>
          </View>
          {streak > 0 && (
            <View accessibilityLabel={`${streak} ${streak === 1 ? 'Tag' : 'Tage'} in Folge gelernt`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, minHeight: 44, borderRadius: 22, backgroundColor: c.goldBg }}>
              <Icon name="fire" size={22} color={c.gold} />
              <T variant="label" color={c.gold}>{streak}</T>
            </View>
          )}
        </Row>
        <View style={{ gap: 6 }}>
          <ProgressBar value={minutes / goal} height={6} color={goalDone ? c.jade : c.gold} />
          <T variant="small" color={c.soft}>
            {goalDone ? `Tagesziel geschafft: ${minutes} Minuten heute` : `Heute ${Math.min(minutes, goal)} von ${goal} Minuten`}
          </T>
        </View>
      </Animated.View>

      <Columns ratio={1.6} left={/* Heutige Lektion als Seite auf dem Papier */ next && (
        <View style={{ backgroundColor: c.card, borderRadius: radius.l, padding: 22, gap: 6 }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <T variant="label" color={c.red}>{read.has(next.id) ? 'Noch einmal lesen' : 'Heute lesen'}</T>
            <T variant="label" color={c.soft}>HSK {next.level}</T>
          </Row>
          <Hz size={40} bold style={{ marginTop: -6 }}>{next.title.zh.replace(/ /g, '')}</Hz>
          <T variant="heading" weight="600">{next.title.de}</T>
          <Hz size={20} color={c.soft} lines={1} style={{ marginTop: 6 }}>{preview(next)}</Hz>
          <Button title="Lektion starten" icon="play" testID="start-lesson" style={{ marginTop: 14 }}
            onPress={() => router.push(`/lesson/${next.id}`)} />
          <T variant="small" color={c.soft} center style={{ marginTop: 4 }}>
            {next.sentences.length} Sätze, etwa {minutesFor(next)} Minuten
          </T>
        </View>
      )} right={<>
      {/* Thema wählen: verändert die heutige Lektion. Blatt statt seitlicher Leiste (die kollidierte mit dem Tab-Wischen). */}
      <View style={{ backgroundColor: c.card, borderRadius: radius.m, paddingHorizontal: 16 }}>
        <ListItem icon={theme ? themeIcon(theme) : 'shuffle-variant'} iconBg={c.paper} iconColor={c.red}
          title={theme ? `Thema: ${themeById(theme)?.label ?? theme}` : 'Thema: zufällig'}
          subtitle="Thema oder Geschichte wählen"
          onPress={() => setThemeSheet(true)} />
      </View>
      {due > 0 && (
        <View style={{ backgroundColor: c.jadeBg, borderRadius: radius.m, paddingHorizontal: 16 }}>
          <ListItem icon="cards-outline" iconBg={c.card} iconColor={c.jade}
            title={`${due} ${due === 1 ? 'Wort' : 'Wörter'} wiederholen`}
            subtitle={`Dauert etwa ${reviewMin} ${reviewMin === 1 ? 'Minute' : 'Minuten'}`} onPress={() => router.push('/review')} />
        </View>
      )}

      {/* Schreiben: eigene Übung neben Lesen, Nachsprechen und Wiederholen */}
      <View style={{ backgroundColor: c.card, borderRadius: radius.m, paddingHorizontal: 16 }}>
        <ListItem icon="draw" iconBg={c.paper} iconColor={c.red} title="Zeichen schreiben"
          subtitle={`Strich für Strich, ${WRITE_WITH}`} onPress={() => router.push('/write')} />
      </View>
      </>} />
      <StorySheet visible={themeSheet} level={level} texts={TEXTS} read={read} value={theme} onShuffle={shuffle}
        onOpen={(id) => router.push(`/lesson/${id}`)} onClose={() => setThemeSheet(false)} />

      {/* Siegelbuch: jeder gelesene Text bekommt ein Siegel */}
      <View style={{ gap: 12, marginTop: 8 }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
          <T variant="title">Deine Siegel</T>
          <T variant="small" color={c.soft}>HSK {level}: {readAtLevel} von {atLevel.length}</T>
        </Row>
        <T variant="small" color={c.soft} style={{ marginTop: -6 }}>
          {readAtLevel ? 'Für jeden Text, den du liest und nachsprichst, bekommst du ein Siegel.' : 'Lies einen Text und sprich ihn nach. Dann bekommst du dein erstes Siegel.'}
        </T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {atLevel.map((t) => {
            const done = read.has(t.id);
            return (
              <PressableScale key={t.id} onPress={() => router.push(`/lesson/${t.id}`)}
                label={`${t.title.de}${done ? ', gelesen' : ''}`}
                style={{ width: 64, minHeight: 64, alignItems: 'center', justifyContent: 'center' }}>
                <Seal char={sealChar(t)} size={56} filled={done} dashed={!done} color={done ? c.red : c.soft} />
              </PressableScale>
            );
          })}
        </View>
      </View>
    </Screen>
  );
}

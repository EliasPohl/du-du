import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { TEXTS, themeById } from '@/lib/data';
import { currentStreak, dayKey } from '@/lib/days';
import { dueCards } from '@/lib/srs';
import { useApp } from '@/lib/store';
import { pickNextText } from '@/lib/textbank';
import { Button, Card, Icon, ListItem, PressableScale, ProgressBar, Row, Screen, T } from '@/ui/kit';
import { font, useTheme } from '@/ui/theme';
import { themeIcon } from '@/ui/theme-icons';

function greeting() {
  const h = new Date().getHours();
  return h < 11 ? { zh: '早上好', de: 'Guten Morgen' } : h < 18 ? { zh: '你好', de: 'Schön, dass du da bist' } : { zh: '晚上好', de: 'Guten Abend' };
}

const enter = (i: number) => FadeInDown.duration(300).delay(60 * i);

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
  const readAtLevel = TEXTS.filter((t) => t.level === level && read.has(t.id)).length;
  const totalAtLevel = TEXTS.filter((t) => t.level === level).length;
  const g = greeting();
  const goalDone = minutes >= goal;

  return (
    <Screen>
      <Animated.View entering={enter(0)}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <T variant="display">{g.zh}</T>
            <T color={c.soft}>{g.de}</T>
          </View>
          <View accessibilityLabel={streak ? `${streak} Tage in Folge` : 'Lernserie noch nicht gestartet'}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.goldBg, paddingHorizontal: 14, minHeight: 44, borderRadius: 22 }}>
            <Icon name="fire" size={22} color={c.gold} />
            <T variant="label" color={c.gold}>{streak ? `${streak} ${streak === 1 ? 'Tag' : 'Tage'}` : 'Heute starten'}</T>
          </View>
        </Row>
      </Animated.View>

      <Animated.View entering={enter(1)}>
        <Card style={{ gap: 10 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T variant="label">{goalDone ? 'Tagesziel geschafft' : 'Tagesziel'}</T>
            <T variant="small" color={c.soft}>{Math.min(minutes, goal)} von {goal} Min.</T>
          </Row>
          <ProgressBar value={minutes / goal} />
        </Card>
      </Animated.View>

      {next && (
        <Animated.View entering={enter(2)}>
          <View style={{ backgroundColor: c.red, borderRadius: 28, padding: 22, gap: 4, overflow: 'hidden' }}>
            <Text3D>读</Text3D>
            <T variant="overline" color="rgba(255,255,255,0.85)">Heutige Lektion · HSK {next.level}</T>
            <T size={36} weight="800" color={c.onRed} style={{ lineHeight: 46 }}>{next.title.zh.replace(/ /g, '')}</T>
            <T color={c.onRed}>{next.title.de}</T>
            <Row gap={16} style={{ marginTop: 6, marginBottom: 14 }}>
              <Meta icon="text-box-outline" text={`${next.sentences.length} Sätze`} />
              <Meta icon="clock-outline" text={`ca. ${Math.max(2, Math.round(next.sentences.length * 0.6))} Min.`} />
              
            </Row>
            <Button title="Lektion starten" icon="play" kind="light" testID="start-lesson" onPress={() => router.push(`/lesson/${next.id}`)} />
          </View>
        </Animated.View>
      )}

      <Animated.View entering={enter(3)}>
        <Card style={{ paddingVertical: 4 }}>
          <ListItem icon="cards-outline" iconBg={c.jadeBg} iconColor={c.jade}
            title={due ? `${due} ${due === 1 ? 'Wort' : 'Wörter'} wiederholen` : 'Wiederholen'}
            subtitle={due ? `Dauert etwa ${Math.max(1, Math.round(due / 6))} Min.` : 'Gerade ist nichts fällig. Tippe beim Lesen auf Wörter, um sie zu lernen.'}
            onPress={due ? () => router.push('/review') : undefined} />
          <View style={{ height: 1, backgroundColor: c.line }} />
          <ListItem icon="book-open-variant" title={`HSK ${level}: ${readAtLevel} von ${totalAtLevel} gelesen`}
            subtitle={`${progress.spokenSentences} Sätze nachgesprochen`} right={<View style={{ width: 70 }}><ProgressBar value={totalAtLevel ? readAtLevel / totalAtLevel : 0} height={8} color={c.red} /></View>} />
        </Card>
      </Animated.View>

      <Animated.View entering={enter(4)} style={{ gap: 10 }}>
        <T variant="heading">Lieber ein Thema?</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <ThemeTile label="Egal" icon="shuffle-variant" active={!theme} onPress={() => setTheme(null)} />
          {themes.map((t) => (
            <ThemeTile key={t} label={themeById(t)?.label ?? t} icon={themeIcon(t)} active={theme === t} onPress={() => setTheme(t)} />
          ))}
        </View>
      </Animated.View>
    </Screen>
  );
}

function Meta({ icon, text }: { icon: Parameters<typeof Icon>[0]['name']; text: string }) {
  return (
    <Row gap={6}>
      <Icon name={icon} size={18} color="rgba(255,255,255,0.9)" />
      <T variant="small" color="rgba(255,255,255,0.9)">{text}</T>
    </Row>
  );
}

/** Großes, blasses Schriftzeichen als ruhiger Hintergrund der Lektionskarte. */
function Text3D({ children }: { children: string }) {
  return (
    <T size={180} color="rgba(255,255,255,0.08)" style={{ position: 'absolute', right: -16, top: -36, lineHeight: 220, fontFamily: undefined, fontWeight: '900' }}>
      {children}
    </T>
  );
}

function ThemeTile({ label, icon, active, onPress }: { label: string; icon: Parameters<typeof Icon>[0]['name']; active: boolean; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <PressableScale onPress={onPress} label={label} role="radio"
      style={{ width: '48%', flexGrow: 1, minHeight: 64, borderRadius: 18, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10,
        backgroundColor: active ? c.redBg : c.card, borderWidth: active ? 2 : 1, borderColor: active ? c.red : c.line }}>
      <Icon name={icon} size={24} color={active ? c.red : c.soft} />
      <T variant="label" style={{ flex: 1, fontFamily: font[active ? 700 : 600] }} color={active ? c.red : c.ink} lines={2}>{label}</T>
    </PressableScale>
  );
}

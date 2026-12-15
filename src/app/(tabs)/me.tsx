import * as Updates from 'expo-updates';
import { Switch, View } from 'react-native';
import { LEVELS, levelsWithTexts } from '@/lib/data';
import { currentStreak } from '@/lib/days';
import { wordStatus } from '@/lib/srs';
import { actions, useApp, type PinyinMode } from '@/lib/store';
import { Card, Icon, ListItem, Row, Screen, Section, Segmented, T, type IconName } from '@/ui/kit';
import { useTheme } from '@/ui/theme';

const PINYIN: { value: PinyinMode; label: string }[] = [{ value: 'all', label: 'Immer' }, { value: 'new', label: 'Neue' }, { value: 'off', label: 'Aus' }];
const SIZES = [{ value: 1, label: 'Normal' }, { value: 1.2, label: 'Groß' }, { value: 1.4, label: 'Sehr groß' }];
const SPEEDS = [{ value: 0.5, label: 'Sehr' }, { value: 0.7, label: 'Mittel' }, { value: 0.85, label: 'Etwas' }];
const GOALS = [5, 10, 15, 20].map((g) => ({ value: g, label: `${g} Min.` }));

function Stat({ value, label, icon, color }: { value: number; label: string; icon: IconName; color: string }) {
  const { c } = useTheme();
  return (
    <Card style={{ flex: 1, alignItems: 'center', padding: 14, gap: 2 }}>
      <Icon name={icon} size={24} color={color} />
      <T variant="title" color={c.ink}>{value}</T>
      <T size={14} color={c.soft} center>{label}</T>
    </Card>
  );
}

function Setting({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 8, paddingVertical: 10 }}>
      <T variant="label">{title}</T>
      {children}
      {hint && <T variant="small" color={c.soft}>{hint}</T>}
    </View>
  );
}

export default function Me() {
  const { c } = useTheme();
  const s = useApp((x) => x.settings);
  const p = useApp((x) => x.progress);
  const cards = useApp((x) => x.cards);
  const known = Object.values(cards).filter((k) => wordStatus(k) === 'known').length;
  const withTexts = levelsWithTexts();
  const levelHint = s.level && !withTexts.includes(s.level)
    ? `Für HSK ${s.level} kommen die Texte bald. Bis dahin gibt es Texte der Stufe darunter.` : undefined;

  return (
    <Screen>
      <T variant="display">Mein Stand</T>
      <Row gap={10}>
        <Stat value={currentStreak(p.streak, p.lastDay)} label="Tage in Folge" icon="fire" color={c.gold} />
        <Stat value={p.readTexts.length} label="Texte gelesen" icon="book-open-variant" color={c.red} />
        <Stat value={known} label="Wörter sicher" icon="check-decagram" color={c.jade} />
      </Row>

      <Section title="Lernen">
        <Setting title="Mein Niveau" hint={levelHint}>
          <Segmented options={LEVELS.slice(0, 3).map((l) => ({ value: l, label: `HSK ${l}` }))} value={s.level ?? 1}
            onChange={(l) => actions.updateSettings({ level: l })} />
          <Segmented options={LEVELS.slice(3).map((l) => ({ value: l, label: `HSK ${l}` }))} value={s.level ?? 1}
            onChange={(l) => actions.updateSettings({ level: l })} />
        </Setting>
        <Setting title="Tagesziel">
          <Segmented options={GOALS} value={s.dailyGoalMin} onChange={(g) => actions.updateSettings({ dailyGoalMin: g })} />
        </Setting>
      </Section>

      <Section title="Lesen und Hören">
        <Setting title="Pinyin über den Zeichen" hint="„Neue“ zeigt Pinyin nur bei Wörtern, die du noch nicht sicher kannst.">
          <Segmented options={PINYIN} value={s.pinyin} onChange={(m) => actions.updateSettings({ pinyin: m })} />
        </Setting>
        <Setting title="Schriftgröße">
          <Segmented options={SIZES} value={s.fontScale < 1 ? 1 : s.fontScale} onChange={(v) => actions.updateSettings({ fontScale: v })} />
        </Setting>
        <Setting title="Wie langsam beim langsamen Vorlesen?">
          <Segmented options={SPEEDS} value={s.slowRate} onChange={(v) => actions.updateSettings({ slowRate: v })} />
        </Setting>
        <ListItem icon="translate" title="Deutsche Übersetzung immer zeigen" subtitle="Sonst erst nach Antippen"
          right={<Switch value={s.showTranslation} onValueChange={(v) => actions.updateSettings({ showTranslation: v })}
            trackColor={{ true: c.red, false: c.line }} thumbColor="#ffffff" accessibilityLabel="Übersetzung immer zeigen" />} />
      </Section>

      <Section title="Über Dúdu">
        <ListItem icon="information-outline" title={`Version ${Updates.runtimeVersion ?? 'dev'}`}
          subtitle={Updates.updateId ? `Update ${Updates.updateId.slice(0, 8)}` : 'Kostenlos und Open Source'} />
        <ListItem icon="shield-check-outline" iconBg={c.jadeBg} iconColor={c.jade} title="Deine Daten bleiben auf diesem Handy" subtitle="Kein Konto, kein Tracking" />
      </Section>
      <T size={13} color={c.soft}>Vokabeln: complete-hsk-vocabulary (MIT), Deutsch: HanDeDict (CC BY-SA 2.0), Englisch: CC-CEDICT. Schrift: Figtree (OFL).</T>
    </Screen>
  );
}

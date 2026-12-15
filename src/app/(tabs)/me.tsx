import * as Updates from 'expo-updates';
import { View } from 'react-native';
import { LEVELS, levelsWithTexts } from '@/lib/data';
import { currentStreak } from '@/lib/days';
import { wordStatus } from '@/lib/srs';
import { actions, useApp, type PinyinMode } from '@/lib/store';
import { Card, Chip, Row, Screen, T } from '@/ui/kit';
import { useTheme } from '@/ui/theme';

const PINYIN: [PinyinMode, string][] = [['all', 'Immer'], ['new', 'Nur neue Wörter'], ['off', 'Aus']];
const SIZES: [number, string][] = [[0.9, 'Klein'], [1, 'Normal'], [1.2, 'Groß'], [1.4, 'Sehr groß']];
const SPEEDS: [number, string][] = [[0.5, 'Sehr langsam'], [0.7, 'Langsam'], [0.85, 'Etwas langsamer']];
const GOALS = [5, 10, 15, 20];

function Stat({ value, label }: { value: string | number; label: string }) {
  const { c } = useTheme();
  return (
    <Card style={{ flex: 1, alignItems: 'center', padding: 14 }}>
      <T size={26} weight="800" color={c.red}>{value}</T>
      <T size={13} color={c.soft} center>{label}</T>
    </Card>
  );
}

export default function Me() {
  const { c } = useTheme();
  const s = useApp((x) => x.settings);
  const p = useApp((x) => x.progress);
  const cards = useApp((x) => x.cards);
  const known = Object.values(cards).filter((k) => wordStatus(k) === 'known').length;
  const withTexts = levelsWithTexts();

  return (
    <Screen>
      <T size={28} weight="800">Mein Stand</T>
      <Row gap={10}>
        <Stat value={currentStreak(p.streak, p.lastDay)} label="Tage in Folge" />
        <Stat value={p.readTexts.length} label="Texte gelesen" />
        <Stat value={known} label="Wörter sicher" />
      </Row>

      <T size={18} weight="700">Mein Niveau</T>
      <Row gap={8} style={{ flexWrap: 'wrap' }}>
        {LEVELS.map((l) => <Chip key={l} label={`HSK ${l}`} active={s.level === l} onPress={() => actions.updateSettings({ level: l })} />)}
      </Row>
      {s.level && !withTexts.includes(s.level) && (
        <T size={14} color={c.soft}>Für HSK {s.level} kommen die Texte bald. Bis dahin gibt es Texte der Stufe darunter.</T>
      )}

      <T size={18} weight="700">Pinyin anzeigen</T>
      <Row gap={8} style={{ flexWrap: 'wrap' }}>
        {PINYIN.map(([m, l]) => <Chip key={m} label={l} active={s.pinyin === m} onPress={() => actions.updateSettings({ pinyin: m })} />)}
      </Row>

      <T size={18} weight="700">Schriftgröße</T>
      <Row gap={8} style={{ flexWrap: 'wrap' }}>
        {SIZES.map(([v, l]) => <Chip key={v} label={l} active={s.fontScale === v} onPress={() => actions.updateSettings({ fontScale: v })} />)}
      </Row>

      <T size={18} weight="700">Langsames Vorlesen</T>
      <Row gap={8} style={{ flexWrap: 'wrap' }}>
        {SPEEDS.map(([v, l]) => <Chip key={v} label={l} active={s.slowRate === v} onPress={() => actions.updateSettings({ slowRate: v })} />)}
      </Row>

      <T size={18} weight="700">Tagesziel</T>
      <Row gap={8} style={{ flexWrap: 'wrap' }}>
        {GOALS.map((g) => <Chip key={g} label={`${g} Min.`} active={s.dailyGoalMin === g} onPress={() => actions.updateSettings({ dailyGoalMin: g })} />)}
      </Row>

      <Row style={{ justifyContent: 'space-between' }}>
        <T size={18} weight="700">Übersetzung immer zeigen</T>
        <Chip label={s.showTranslation ? 'An' : 'Aus'} active={s.showTranslation} onPress={() => actions.updateSettings({ showTranslation: !s.showTranslation })} />
      </Row>

      <View style={{ marginTop: 16, gap: 4 }}>
        <T size={13} color={c.soft}>Dúdu · Version {Updates.runtimeVersion ?? 'dev'}{Updates.updateId ? ` · Update ${Updates.updateId.slice(0, 8)}` : ''}</T>
        <T size={13} color={c.soft}>Kostenlos und Open Source. Alle Daten bleiben auf diesem Handy.</T>
        <T size={13} color={c.soft}>Vokabeln: complete-hsk-vocabulary (MIT), Deutsch: HanDeDict (CC BY-SA 2.0), Englisch: CC-CEDICT.</T>
      </View>
    </Screen>
  );
}

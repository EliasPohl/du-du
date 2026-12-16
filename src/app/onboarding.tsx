import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { levelChar, LEVELS } from '@/lib/data';
import { actions } from '@/lib/store';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Button, Card, Hz, Icon, Row, Screen, Seal, T } from '@/ui/kit';
import { useTheme } from '@/ui/theme';

const LEVEL_INFO: Record<number, string> = {
  1: 'Anfang: Familie, Zahlen, einfache Sätze',
  2: 'Alltag: Einkaufen, Wetter, Wege',
  3: 'Erzählen: Reisen, Gesundheit, Feste',
  4: 'Längere Texte über viele Themen',
  5: 'Zeitung und Geschichten',
  6: 'Fast alles, mit wenigen Lücken',
};

export default function Onboarding() {
  const { c } = useTheme();
  const [level, setLevel] = useState<number | null>(null);
  return (
    <Screen>
      <View style={{ gap: 10, marginTop: 16, marginBottom: 8 }}>
        <Seal size={72} />
        <Hz size={52} bold style={{ marginTop: 12 }}>你好</Hz>
        <T variant="display">Willkommen bei Dúdu</T>
        <T color={c.soft}>Jeden Tag ein kurzer Text auf deinem Niveau. Du liest, hörst ihn dir an und sprichst ihn nach.</T>
      </View>
      <T variant="title">Wie gut kannst du schon Chinesisch?</T>
      <View style={{ gap: 10 }}>
        {LEVELS.map((l, i) => (
          <Animated.View key={l} entering={FadeInDown.duration(280).delay(40 * i)}>
          <Card label={`HSK ${l}`} onPress={() => setLevel(l)}
            style={{ borderWidth: 2, borderColor: level === l ? c.red : c.line, backgroundColor: level === l ? c.redBg : c.card, padding: 14 }}>
            <Row gap={14}>
              <Seal char={levelChar(l)} size={48} filled={level === l} color={level === l ? c.red : c.soft} />
              <View style={{ flex: 1 }}>
                <T variant="heading">HSK {l}</T>
                <T variant="small" color={c.soft}>{LEVEL_INFO[l]}</T>
              </View>
              <Icon name={level === l ? 'radiobox-marked' : 'radiobox-blank'} size={28} color={level === l ? c.red : c.soft} />
            </Row>
          </Card>
          </Animated.View>
        ))}
      </View>
      <T variant="small" color={c.soft}>Unsicher? Nimm lieber eine Stufe leichter. Du kannst sie jederzeit unter „Stand“ ändern.</T>
      <Button title="Los geht's" icon="arrow-right" disabled={level == null} onPress={() => { actions.updateSettings({ level }); router.replace('/'); }} />
    </Screen>
  );
}

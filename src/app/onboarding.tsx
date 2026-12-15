import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { LEVELS } from '@/lib/data';
import { actions } from '@/lib/store';
import { Button, Card, Row, Screen, Seal, T } from '@/ui/kit';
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
      <View style={{ backgroundColor: c.red, borderRadius: 30, padding: 24, gap: 12, marginTop: 8 }}>
        <Seal size={64} />
        <T size={34} weight="800" color={c.onRed}>你好！ Willkommen bei Dúdu.</T>
        <T size={18} color={c.onRed}>Jeden Tag ein kurzer Text auf deinem Niveau: lesen, anhören, nachsprechen.</T>
      </View>
      <T size={20} weight="700">Wie gut kannst du schon Chinesisch?</T>
      <View style={{ gap: 10 }}>
        {LEVELS.map((l) => (
          <Card key={l} onPress={() => setLevel(l)}
            style={{ borderWidth: 2, borderColor: level === l ? c.red : c.line, backgroundColor: level === l ? c.redBg : c.card, padding: 14 }}>
            <Row gap={14}>
              <View style={{ width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
                backgroundColor: level === l ? c.red : c.goldBg }}>
                <T size={20} weight="800" color={level === l ? c.onRed : c.gold}>{l}</T>
              </View>
              <View style={{ flex: 1 }}>
                <T size={18} weight="700">HSK {l}</T>
                <T size={15} color={c.soft}>{LEVEL_INFO[l]}</T>
              </View>
            </Row>
          </Card>
        ))}
      </View>
      <T size={15} color={c.soft}>Unsicher? Nimm lieber eine Stufe leichter. Du kannst sie jederzeit unter „Stand“ ändern.</T>
      <Button title="Los geht's" disabled={level == null} onPress={() => { actions.updateSettings({ level }); router.replace('/'); }} />
    </Screen>
  );
}

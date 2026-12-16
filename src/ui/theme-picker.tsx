import { Modal, Pressable, ScrollView, View } from 'react-native';
import { THEMES } from '@/lib/data';
import { Icon, IconButton, PressableScale, Row, T } from './kit';
import { useTheme } from './theme';
import { themeIcon } from './theme-icons';

/**
 * Themen als Raster in einem Auswahlfenster von unten (Material 3 „Bottom sheet“), statt einer langen Zeile zum Wischen.
 * Jede Kachel zeigt Symbol, Namen und wie viele Wörter es auf der gewählten Stufe gibt.
 */
export function ThemePicker({ visible, value, counts, total, onPick, onClose }: {
  visible: boolean; value: string | null; counts: Record<string, number>; total: number;
  onPick: (theme: string | null) => void; onClose: () => void;
}) {
  const { c } = useTheme();
  const tiles: { id: string | null; label: string; n: number }[] = [
    { id: null, label: 'Alle Themen', n: total },
    ...THEMES.filter((t) => (counts[t.id] ?? 0) > 0).map((t) => ({ id: t.id, label: t.label, n: counts[t.id] ?? 0 })),
  ];
  return (
    <Modal transparent animationType="slide" visible={visible} onRequestClose={onClose}>
      <Pressable accessibilityLabel="Schließen" style={{ flex: 1, backgroundColor: c.scrim }} onPress={onClose} />
      <View style={{ backgroundColor: c.paper, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 12, maxHeight: '80%' }}>
        <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: c.line }} />
        <Row style={{ justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8 }}>
          <T variant="title">Thema wählen</T>
          <IconButton icon="close" label="Schließen" color={c.soft} onPress={onClose} />
        </Row>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {tiles.map((t) => {
            const on = t.id === value;
            return (
              <PressableScale key={t.id ?? 'alle'} role="radio" checked={on} label={`${t.label}, ${t.n} Wörter`}
                onPress={() => { onPick(t.id); onClose(); }}
                style={{ width: '48%', flexGrow: 1, minHeight: 72, borderRadius: 16, padding: 12, gap: 4, justifyContent: 'center',
                  backgroundColor: on ? c.ink : c.card }}>
                <Row gap={8}>
                  <Icon name={t.id ? themeIcon(t.id) : 'shape-outline'} size={22} color={on ? c.paper : c.red} />
                  <T variant="label" color={on ? c.paper : c.ink} lines={2} style={{ flex: 1 }}>{t.label}</T>
                </Row>
                <T variant="small" color={on ? c.paper : c.soft}>{t.n} Wörter</T>
              </PressableScale>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
}

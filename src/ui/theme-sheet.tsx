import { Modal, Pressable, ScrollView, View } from 'react-native';
import { themeById } from '@/lib/data';
import { Icon, IconButton, PressableScale, Row, T } from './kit';
import { maxContentWidth, useTheme } from './theme';
import { themeIcon } from './theme-icons';

export interface ThemeOption { id: string; total: number; unread: number }

/**
 * Thema für die nächste Lektion wählen. Früher eine seitlich scrollende Chip-Leiste auf der Startseite:
 * Die kollidierte mit dem Wischen zwischen den Tabs und zeigte auch Themen anderer Stufen.
 * Jetzt ein Blatt von unten mit allen Themen der Stufe als Kacheln (wie die Themen in der Wortliste).
 */
export function ThemeSheet({ visible, level, options, value, onChange, onClose }: {
  visible: boolean; level: number; options: ThemeOption[]; value: string | null;
  onChange: (id: string | null) => void; onClose: () => void;
}) {
  const { c } = useTheme();
  if (!visible) return null;
  const unreadAll = options.reduce((n, o) => n + o.unread, 0);
  const tile = (id: string | null, label: string, icon: Parameters<typeof Icon>[0]['name'], note: string) => {
    const active = value === id;
    return (
      <PressableScale key={id ?? 'egal'} role="radio" checked={active} label={`${label}, ${note}`}
        onPress={() => { onChange(id); onClose(); }}
        style={{ width: '47%', flexGrow: 1, minHeight: 88, borderRadius: 18, padding: 14, gap: 8,
          backgroundColor: active ? c.redBg : c.card, borderWidth: 2, borderColor: active ? c.red : 'transparent' }}>
        <Row gap={10} style={{ alignItems: 'flex-start' }}>
          <Icon name={icon} size={22} color={c.red} />
          <T variant="label" lines={2} style={{ flex: 1 }}>{label}</T>
        </Row>
        <T size={14} color={c.soft}>{note}</T>
      </PressableScale>
    );
  };
  return (
    <Modal transparent animationType="slide" visible onRequestClose={onClose}>
      <Pressable accessibilityLabel="Schließen" style={{ flex: 1, backgroundColor: c.scrim }} onPress={onClose} />
      <View style={{ width: '100%', maxWidth: maxContentWidth, maxHeight: '80%', alignSelf: 'center', backgroundColor: c.paper,
        borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 12 }}>
        <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: c.line }} />
        <Row style={{ paddingHorizontal: 20, paddingTop: 8 }}>
          <View style={{ flex: 1 }}>
            <T variant="title">Thema wählen</T>
            <T variant="small" color={c.soft}>Für die nächste Lektion in HSK {level}</T>
          </View>
          <IconButton icon="close" label="Schließen" color={c.soft} onPress={onClose} />
        </Row>
        <ScrollView contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, padding: 20, paddingBottom: 40 }}>
          {tile(null, 'Egal', 'shuffle-variant', unreadAll ? `${unreadAll} neue Texte` : 'Alle gelesen')}
          {options.map((o) => tile(o.id, themeById(o.id)?.label ?? o.id, themeIcon(o.id),
            o.unread ? `${o.unread} von ${o.total} neu` : `alle ${o.total} gelesen`))}
        </ScrollView>
      </View>
    </Modal>
  );
}

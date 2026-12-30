import { View } from 'react-native';
import type { Tally } from '@/lib/progress';
import { PressableScale, Row, T } from './kit';
import { useTheme } from './theme';

export type StatusFilter = 'all' | 'open' | 'learning' | 'known';

/** Gestapelter Balken: sicher (Jade), am Lernen (Gold), offen (Fläche). */
export function TallyBar({ t, height = 8 }: { t: Tally; height?: number }) {
  const { c } = useTheme();
  const part = (n: number) => (t.total ? n / t.total : 0);
  return (
    <View importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', height, borderRadius: height / 2, overflow: 'hidden', backgroundColor: c.line }}>
      <View style={{ flex: part(t.known), backgroundColor: c.jade }} />
      <View style={{ flex: part(t.learning), backgroundColor: c.gold }} />
      <View style={{ flex: part(t.open) }} />
    </View>
  );
}

export const tallyText = (t: Tally) => `${t.known} sicher, ${t.learning} am Lernen, ${t.open} offen`;

/** Legende, deren Einträge zugleich filtern: Antippen zeigt genau diese Wörter. */
export function TallyLegend({ t, value, onChange }: { t: Tally; value?: StatusFilter; onChange?: (f: StatusFilter) => void }) {
  const { c } = useTheme();
  const items: { id: StatusFilter; n: number; label: string; dot: string }[] = [
    { id: 'known', n: t.known, label: 'sicher', dot: c.jade },
    { id: 'learning', n: t.learning, label: 'am Lernen', dot: c.gold },
    { id: 'open', n: t.open, label: 'offen', dot: c.line },
  ];
  // Ohne Filter ist die Legende ein einziger Satz, sonst sind es sechs Halte für die Vorlesefunktion.
  return (
    <View {...(!onChange && { accessible: true, role: 'group', accessibilityLabel: tallyText(t) })} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
      {items.map((it) => {
        const on = value === it.id;
        const body = (
          <>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: it.dot, borderWidth: it.id === 'open' ? 1.5 : 0, borderColor: c.soft }} />
            <T size={15} weight="600" color={on ? c.paper : c.ink}>{it.n}</T>
            <T size={15} color={on ? c.paper : c.soft}>{it.label}</T>
          </>
        );
        if (!onChange) return <Row key={it.id} gap={6} style={{ paddingRight: 10, minHeight: 28 }}>{body}</Row>;
        return (
          <PressableScale key={it.id} role="radio" checked={on} label={`${it.n} ${it.label}${on ? ', Filter aktiv' : ''}`}
            onPress={() => onChange(on ? 'all' : it.id)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, minHeight: 48, borderRadius: 24,
              backgroundColor: on ? c.ink : 'transparent' }}>
            {body}
          </PressableScale>
        );
      })}
    </View>
  );
}

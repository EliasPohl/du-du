import { useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { sealChar, themeById } from '@/lib/data';
import type { ReadingText } from '@/lib/types';
import { Button, Hz, Icon, IconButton, PressableScale, Row, Seal, T, type IconName } from './kit';
import { useLargeText, useRoomBelow } from './layout';
import { Grip, SheetFrame } from './sheet';
import { useTheme } from './theme';
import { themeIcon } from './theme-icons';

/** Blatt von unten mit Kopf (Titel, Untertitel, Schließen) und scrollbarem Inhalt. */
function Sheet({ title, subtitle, onClose, onBack, children }: {
  title: string; subtitle?: string; onClose: () => void; onBack?: () => void; children: ReactNode;
}) {
  const { c } = useTheme();
  const large = useLargeText();
  return (
    <SheetFrame onClose={onClose} onBack={onBack} maxHeight="82%">
      <View style={{ paddingTop: 12, flexShrink: 1 }}>
        <Grip />
        <Row gap={4} style={{ paddingHorizontal: onBack ? 8 : 20, paddingTop: 8 }}>
          {onBack && <IconButton icon="arrow-left" label="Zurück zu den Themen" onPress={onBack} />}
          <View style={{ flex: 1 }}>
            <T variant="title" lines={large ? undefined : 1}>{title}</T>
            {subtitle && <T variant="small" color={c.soft}>{subtitle}</T>}
          </View>
          <IconButton icon="close" label="Schließen" color={c.soft} onPress={onClose} />
        </Row>
        {/* key: Jeder Schritt fängt oben an, auch wenn man im Schritt davor nach unten geblättert hat. */}
        <ScrollView key={title} contentContainerStyle={{ padding: 20, paddingBottom: useRoomBelow(40), gap: 10 }}>{children}</ScrollView>
      </View>
    </SheetFrame>
  );
}

export interface Tile { id: string | null; label: string; icon: IconName; note: string }

/** Kacheln zum Auswählen (Thema). Die gewählte ist rot umrandet. Bei großer Systemschrift stehen sie untereinander. */
export function TileGrid({ tiles, value, onPick }: { tiles: Tile[]; value: string | null; onPick: (id: string | null) => void }) {
  const { c } = useTheme();
  const large = useLargeText();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {tiles.map((t) => {
        const active = value === t.id;
        return (
          <PressableScale key={t.id ?? 'alle'} role="radio" checked={active} label={`${t.label}, ${t.note}`} onPress={() => onPick(t.id)}
            style={{ width: large ? '100%' : '47%', flexGrow: 1, minHeight: 84, borderRadius: 18, padding: 14, gap: 8,
              backgroundColor: active ? c.redBg : c.card, borderWidth: 2, borderColor: active ? c.red : 'transparent' }}>
            <Row gap={10} style={{ alignItems: 'flex-start' }}>
              <Icon name={t.icon} size={22} color={c.red} />
              <T variant="label" hyphenate style={{ flex: 1 }}>{t.label}</T>
            </Row>
            <T size={14} color={c.soft}>{t.note}</T>
          </PressableScale>
        );
      })}
    </View>
  );
}

/** Thema wählen (z. B. beim Schreiben): ein Schritt, Kacheln. */
export function ThemeSheet({ visible, title, subtitle, tiles, value, onChange, onClose }: {
  visible: boolean; title: string; subtitle?: string; tiles: Tile[]; value: string | null;
  onChange: (id: string | null) => void; onClose: () => void;
}) {
  if (!visible) return null;
  return (
    <Sheet title={title} subtitle={subtitle} onClose={onClose}>
      <TileGrid tiles={tiles} value={value} onPick={(id) => { onChange(id); onClose(); }} />
    </Sheet>
  );
}

const textsNote = (total: number, read: number) =>
  read === 0 ? `${total} ${total === 1 ? 'Geschichte' : 'Geschichten'}` : read === total ? 'alle gelesen' : `${read} von ${total} gelesen`;

/**
 * Startseite: Geschichte wählen. Schritt 1 Themen als Kacheln (oder „Zufällig“),
 * Schritt 2 die Geschichten des Themas zum direkten Öffnen, dazu „Zufällig aus diesem Thema“.
 * Früher eine seitliche Chip-Leiste: kollidierte mit dem Tab-Wischen und zeigte Themen anderer Stufen.
 */
export function StorySheet({ visible, level, texts, read, value, onShuffle, onOpen, onClose }: {
  visible: boolean; level: number; texts: readonly ReadingText[]; read: ReadonlySet<string>; value: string | null;
  /** „Zufällig“ angetippt, auch wenn es schon gewählt war: aus allen (null) oder aus einem Thema */
  onShuffle: (id: string | null) => void; onOpen: (textId: string) => void; onClose: () => void;
}) {
  const { c } = useTheme();
  const large = useLargeText();
  const [open, setOpen] = useState<string | null>(null);
  if (!visible) return null;
  const atLevel = texts.filter((t) => t.level === level);
  const close = () => { setOpen(null); onClose(); };

  if (open) {
    const list = atLevel.filter((t) => t.theme === open);
    return (
      <Sheet title={themeById(open)?.label ?? open} subtitle={`HSK ${level}, ${textsNote(list.length, list.filter((t) => read.has(t.id)).length)}`}
        onClose={close} onBack={() => setOpen(null)}>
        <Button title="Zufällig aus diesem Thema" icon="shuffle-variant" kind="secondary" onPress={() => { onShuffle(open); close(); }} />
        {list.map((t) => {
          const done = read.has(t.id);
          return (
            <PressableScale key={t.id} testID="story" label={`${t.title.de}${done ? ', gelesen' : ''}`} onPress={() => { close(); onOpen(t.id); }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, borderRadius: 18, backgroundColor: c.card, minHeight: 72 }}>
              <Seal char={sealChar(t)} size={44} filled={done} dashed={!done} color={done ? undefined : c.soft} />
              <View style={{ flex: 1 }}>
                <Hz size={22} bold lines={large ? undefined : 1}>{t.title.zh.replace(/ /g, '')}</Hz>
                <T variant="small" color={c.soft} lines={large ? undefined : 2}>{t.title.de}</T>
              </View>
              <Icon name="chevron-right" size={24} color={c.soft} />
            </PressableScale>
          );
        })}
      </Sheet>
    );
  }

  const themes = [...new Set(atLevel.map((t) => t.theme))]
    .map((id) => ({ id, total: atLevel.filter((t) => t.theme === id).length, read: atLevel.filter((t) => t.theme === id && read.has(t.id)).length }))
    .sort((a, b) => b.total - a.total || a.id.localeCompare(b.id));
  const tiles: Tile[] = [
    { id: null, label: 'Zufällig', icon: 'shuffle-variant', note: `Aus allen ${atLevel.length}` },
    ...themes.map((t) => ({ id: t.id, label: themeById(t.id)?.label ?? t.id, icon: themeIcon(t.id), note: textsNote(t.total, t.read) })),
  ];
  return (
    <Sheet title="Geschichte wählen" subtitle={`HSK ${level}. Thema antippen zeigt seine Geschichten.`} onClose={close}>
      <TileGrid tiles={tiles} value={value} onPick={(id) => { if (id) setOpen(id); else { onShuffle(null); close(); } }} />
    </Sheet>
  );
}

import type { ReactNode } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useLayout } from './layout';
import { maxContentWidth, radius, useTheme } from './theme';

/** Fenster über dem Bildschirm: auf dem Handy ein Blatt von unten, am Laptop ein Dialog in der Mitte. Esc und Klick daneben schließen. */
export function SheetFrame({ children, onClose, onBack = onClose, maxHeight = '90%', width = maxContentWidth }: {
  children: ReactNode; onClose: () => void;
  /** Zurück-Taste oder Esc, wenn das Fenster mehrere Schritte hat. */
  onBack?: () => void; maxHeight?: `${number}%`;
  /** Breite am Laptop. */
  width?: number;
}) {
  const { c } = useTheme();
  const { wide } = useLayout();
  return (
    <Modal transparent animationType={wide ? 'fade' : 'slide'} visible onRequestClose={onBack}>
      <Pressable accessibilityRole="button" accessibilityLabel="Schließen" onPress={onClose}
        style={wide ? { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.scrim } : { flex: 1, backgroundColor: c.scrim }} />
      {wide ? (
        <View pointerEvents="box-none" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <View style={{ width: '100%', maxWidth: width, maxHeight, flexShrink: 1, backgroundColor: c.paper, borderRadius: radius.l, overflow: 'hidden' }}>{children}</View>
        </View>
      ) : (
        <View style={{ width: '100%', maxWidth: maxContentWidth, maxHeight, flexShrink: 1, alignSelf: 'center', backgroundColor: c.paper,
          borderTopLeftRadius: 28, borderTopRightRadius: 28 }}>{children}</View>
      )}
    </Modal>
  );
}

/** Griff am oberen Rand; nur beim Blatt von unten, am Laptop gibt es nichts zu ziehen. */
export function Grip() {
  const { c } = useTheme();
  const { wide } = useLayout();
  if (wide) return null;
  return <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: c.line }} />;
}

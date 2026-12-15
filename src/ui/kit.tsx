import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { radius, useTheme } from './theme';

export const tap = () => Haptics.selectionAsync().catch(() => {});

export function Screen({ children, scroll = true, pad = true }: { children: ReactNode; scroll?: boolean; pad?: boolean }) {
  const { c } = useTheme();
  const inner = <View style={[pad && { padding: 20, paddingBottom: 32 }, { gap: 16 }]}>{children}</View>;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }} edges={['top', 'left', 'right']}>
      {scroll ? <ScrollView contentContainerStyle={{ flexGrow: 1 }}>{inner}</ScrollView> : <View style={{ flex: 1 }}>{inner}</View>}
    </SafeAreaView>
  );
}

export function T({ children, size = 17, weight = '400', color, center, style }: {
  children: ReactNode; size?: number; weight?: '400' | '500' | '600' | '700' | '800';
  color?: string; center?: boolean; style?: object;
}) {
  const { c } = useTheme();
  return (
    <Text style={[{ fontSize: size, fontWeight: weight, color: color ?? c.ink, lineHeight: size * 1.35 },
      center && { textAlign: 'center' }, style]}>
      {children}
    </Text>
  );
}

export function Button({ title, onPress, kind = 'primary', icon, disabled, style }: {
  title: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'light'; icon?: ReactNode;
  disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  const bg = kind === 'primary' ? c.red : kind === 'light' ? '#ffffff' : c.card;
  const fg = kind === 'primary' ? c.onRed : kind === 'light' ? c.red : c.ink;
  const shadow = kind === 'primary' ? c.red2 : kind === 'light' ? 'rgba(0,0,0,0.18)' : c.line;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [styles.btn, {
        backgroundColor: bg, opacity: disabled ? 0.5 : 1,
        borderBottomColor: shadow, borderBottomWidth: pressed ? 1 : 5,
        transform: [{ translateY: pressed ? 4 : 0 }],
        borderWidth: kind === 'secondary' ? 1 : 0, borderColor: c.line,
      }, style]}>
      {icon}
      <Text style={{ color: fg, fontSize: 19, fontWeight: '700' }}>{title}</Text>
    </Pressable>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const { c } = useTheme();
  const s = [{ backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: radius.m, padding: 18 }, style];
  if (!onPress) return <View style={s}>{children}</View>;
  return (
    <Pressable onPress={() => { tap(); onPress(); }} style={({ pressed }) => [s, pressed && { opacity: 0.8 }]}>
      {children}
    </Pressable>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={() => { tap(); onPress?.(); }}
      style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 99, minHeight: 40, justifyContent: 'center',
        backgroundColor: active ? c.red : c.card, borderWidth: 1, borderColor: active ? c.red : c.line }}>
      <Text style={{ color: active ? c.onRed : c.ink, fontWeight: '600', fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}

export function Seal({ size = 56 }: { size?: number }) {
  const { c } = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.22, backgroundColor: c.red, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: size * 0.74, height: size * 0.74, borderRadius: size * 0.14, borderWidth: Math.max(2, size * 0.04),
        borderColor: '#fffaf4', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#fffaf4', fontSize: size * 0.46, fontWeight: '900' }}>读</Text>
      </View>
    </View>
  );
}

export function Row({ children, gap = 12, style }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  btn: { minHeight: 60, borderRadius: radius.m, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 20 },
});

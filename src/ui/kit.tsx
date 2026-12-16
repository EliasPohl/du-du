import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import * as Haptics from 'expo-haptics';
import { useEffect, type ComponentProps, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { font, radius, touch, type, useTheme, zh, type TypeName, type Weight } from './theme';

// Bausteine der Oberfläche. Regeln dazu: wissen/gestaltung.md

export const tap = () => Haptics.selectionAsync().catch(() => {});
export const success = () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];
export function Icon({ name, size = 24, color }: { name: IconName; size?: number; color?: string }) {
  const { c } = useTheme();
  return <MaterialCommunityIcons name={name} size={size} color={color ?? c.ink} />;
}

const APressable = Animated.createAnimatedComponent(Pressable);

/** Drückbare Fläche, die beim Drücken leicht federt und Haptik gibt. */
export function PressableScale({ children, onPress, onLongPress, style, disabled, label, role = 'button', testID }: {
  children: ReactNode; onPress?: () => void; onLongPress?: () => void; style?: StyleProp<ViewStyle>;
  disabled?: boolean; label?: string; role?: 'button' | 'link' | 'tab' | 'radio' | 'checkbox'; testID?: string;
}) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <APressable
      accessibilityRole={role} accessibilityLabel={label} testID={testID}
      disabled={disabled}
      onPressIn={() => { s.set(withSpring(0.97, { damping: 20, stiffness: 400 })); }}
      onPressOut={() => { s.set(withSpring(1, { damping: 14, stiffness: 300 })); }}
      onPress={onPress ? () => { tap(); onPress(); } : undefined}
      onLongPress={onLongPress ? () => { tap(); onLongPress(); } : undefined}
      style={[anim, style]}>
      {children}
    </APressable>
  );
}

export function Screen({ children, scroll = true, pad = true, edges = ['top', 'left', 'right'] }: {
  children: ReactNode; scroll?: boolean; pad?: boolean; edges?: ('top' | 'bottom' | 'left' | 'right')[];
}) {
  const { c } = useTheme();
  const inner = <View style={[pad && { padding: 20, paddingBottom: 40 }, { gap: 16 }]}>{children}</View>;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }} edges={edges}>
      {scroll ? <ScrollView contentContainerStyle={{ flexGrow: 1 }}>{inner}</ScrollView> : <View style={{ flex: 1 }}>{inner}</View>}
    </SafeAreaView>
  );
}

type WeightStr = '400' | '500' | '600' | '700' | '800';
export function T({ children, size, weight, variant = 'body', color, center, style, lines }: {
  children: ReactNode; size?: number; weight?: WeightStr; variant?: TypeName;
  color?: string; center?: boolean; style?: StyleProp<TextStyle>; lines?: number;
}) {
  const { c } = useTheme();
  const v = type[variant];
  const fs = size ?? v.size;
  const w = (weight ? Number(weight) : v.weight) as Weight;
  return (
    <Text numberOfLines={lines} style={[{ fontSize: fs, fontFamily: font[w], color: color ?? c.ink, lineHeight: Math.round(fs * 1.4) },
      center && { textAlign: 'center' }, style]}>
      {children}
    </Text>
  );
}

/** Chinesischer Text in der Song-Schrift. size in sp, wird nicht mit der Zeichengröße skaliert (dafür hz() nutzen). */
export function Hz({ children, size = 28, bold, color, center, style, lines }: {
  children: ReactNode; size?: number; bold?: boolean; color?: string; center?: boolean; style?: StyleProp<TextStyle>; lines?: number;
}) {
  const { c } = useTheme();
  return (
    <Text numberOfLines={lines} style={[{ fontSize: size, fontFamily: zh[bold ? 700 : 500], color: color ?? c.ink, lineHeight: Math.round(size * 1.45) },
      center && { textAlign: 'center' }, style]}>
      {children}
    </Text>
  );
}

export function Button({ title, onPress, kind = 'primary', icon, disabled, style, testID }: {
  title: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'light'; icon?: IconName;
  disabled?: boolean; style?: StyleProp<ViewStyle>; testID?: string;
}) {
  const { c } = useTheme();
  const bg = kind === 'primary' ? c.red : kind === 'light' ? '#ffffff' : c.card;
  const fg = kind === 'primary' ? c.onRed : kind === 'light' ? c.red : c.ink;
  const edge = kind === 'primary' ? c.red2 : kind === 'light' ? 'rgba(0,0,0,0.16)' : c.line;
  return (
    <PressableScale onPress={onPress} disabled={disabled} label={title} testID={testID}
      style={[styles.btn, { backgroundColor: bg, opacity: disabled ? 0.45 : 1, borderBottomColor: edge,
        borderWidth: kind === 'secondary' ? 1 : 0, borderColor: c.line }, style]}>
      {icon && <Icon name={icon} size={22} color={fg} />}
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: fg, fontSize: 18, fontFamily: font[700], flexShrink: 1 }}>{title}</Text>
    </PressableScale>
  );
}

export function IconButton({ icon, onPress, label, color, bg, size = touch.min }: {
  icon: IconName; onPress: () => void; label: string; color?: string; bg?: string; size?: number;
}) {
  const { c } = useTheme();
  return (
    <PressableScale onPress={onPress} label={label}
      style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: bg ?? 'transparent' }}>
      <Icon name={icon} size={26} color={color ?? c.ink} />
    </PressableScale>
  );
}

export function Card({ children, style, onPress, label, testID }: {
  children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; label?: string; testID?: string;
}) {
  const { c } = useTheme();
  const s = [{ backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: radius.m, padding: 18 }, style];
  if (!onPress) return <View style={s}>{children}</View>;
  return <PressableScale onPress={onPress} label={label} testID={testID} style={s}>{children}</PressableScale>;
}

export function Chip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress?: () => void; icon?: IconName }) {
  const { c } = useTheme();
  const fg = active ? c.onRed : c.ink;
  return (
    <PressableScale onPress={onPress} label={label} role={onPress ? 'button' : undefined}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, minHeight: touch.min, borderRadius: 99,
        backgroundColor: active ? c.red : c.card, borderWidth: 1, borderColor: active ? c.red : c.line }}>
      {icon && <Icon name={icon} size={20} color={active ? c.onRed : c.soft} />}
      <Text style={{ color: fg, fontFamily: font[600], fontSize: 16 }}>{label}</Text>
    </PressableScale>
  );
}

/** Auswahl aus wenigen Möglichkeiten, wie Material „Segmented Button“. */
export function Segmented<V extends string | number>({ options, value, onChange }: {
  options: { value: V; label: string }[]; value: V; onChange: (v: V) => void;
}) {
  const { c } = useTheme();
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', borderRadius: radius.s, borderWidth: 1, borderColor: c.line,
      backgroundColor: c.paper, padding: 4, gap: 4 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <PressableScale key={String(o.value)} role="radio" label={o.label} onPress={() => onChange(o.value)}
            style={{ flex: 1, minHeight: touch.min, borderRadius: radius.s - 4, alignItems: 'center', justifyContent: 'center',
              backgroundColor: on ? c.card : 'transparent', borderWidth: on ? 1 : 0, borderColor: c.line }}>
            <Text style={{ fontFamily: font[on ? 700 : 600], fontSize: 16, color: on ? c.red : c.soft }}>{o.label}</Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

export function ListItem({ icon, iconColor, iconBg, title, subtitle, right, onPress }: {
  icon?: IconName; iconColor?: string; iconBg?: string; title: string; subtitle?: string; right?: ReactNode; onPress?: () => void;
}) {
  const { c } = useTheme();
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingVertical: 10 }}>
      {icon && (
        <View style={{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: iconBg ?? c.goldBg }}>
          <Icon name={icon} size={24} color={iconColor ?? c.gold} />
        </View>
      )}
      <View style={{ flex: 1 }}>
        <T variant="label">{title}</T>
        {subtitle && <T variant="small" color={c.soft}>{subtitle}</T>}
      </View>
      {right ?? (onPress && <Icon name="chevron-right" size={26} color={c.soft} />)}
    </View>
  );
  return onPress ? <PressableScale onPress={onPress} label={title}>{body}</PressableScale> : body;
}

/** Abschnitt mit Überschrift und Karte. */
export function Section({ title, children, hint }: { title: string; children: ReactNode; hint?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <T variant="heading" style={{ marginLeft: 4, marginTop: 8 }}>{title}</T>
      <Card style={{ paddingVertical: 6, gap: 4 }}>{children}</Card>
      {hint && <T variant="small" color={c.soft} style={{ marginLeft: 4 }}>{hint}</T>}
    </View>
  );
}

export function EmptyState({ icon, title, text, action }: {
  icon: IconName; title: string; text: string; action?: { title: string; onPress: () => void; icon?: IconName };
}) {
  const { c } = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: 12, paddingVertical: 32, paddingHorizontal: 12 }}>
      <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: c.jadeBg, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={48} color={c.jade} />
      </View>
      <T variant="title" center>{title}</T>
      <T center color={c.soft}>{text}</T>
      {action && <Button title={action.title} icon={action.icon} onPress={action.onPress} style={{ alignSelf: 'stretch', marginTop: 8 }} />}
    </View>
  );
}

export function ProgressBar({ value, color, height = 10 }: { value: number; color?: string; height?: number }) {
  const { c } = useTheme();
  const w = useSharedValue(0);
  useEffect(() => { w.set(withTiming(Math.max(0, Math.min(1, value)), { duration: 600 })); }, [value, w]);
  const anim = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return (
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
      style={{ height, borderRadius: height / 2, backgroundColor: c.line, overflow: 'hidden' }}>
      <Animated.View style={[{ height: '100%', borderRadius: height / 2, backgroundColor: color ?? c.jade }, anim]} />
    </View>
  );
}

/**
 * Siegel (印章): das Erkennungszeichen der App. Gefüllt = geschafft, Umriss = noch offen.
 * Leicht unregelmäßige Ecken und ein innerer Rand wie bei einem echten Stempel.
 */
export function Seal({ char = '读', size = 56, filled = true, dashed = false, color }: { char?: string; size?: number; filled?: boolean; dashed?: boolean; color?: string }) {
  const { c } = useTheme();
  const red = color ?? c.red;
  const fg = filled ? c.onRed : red;
  return (
    <View style={{ width: size, height: size, borderTopLeftRadius: size * 0.2, borderTopRightRadius: size * 0.26,
      borderBottomRightRadius: size * 0.18, borderBottomLeftRadius: size * 0.24, backgroundColor: filled ? red : 'transparent',
      borderWidth: filled ? 0 : Math.max(1.5, size * 0.035), borderColor: red, borderStyle: dashed ? 'dashed' : 'solid',
      alignItems: 'center', justifyContent: 'center', transform: [{ rotate: filled ? '-3deg' : '0deg' }] }}>
      <View style={{ width: size * 0.78, height: size * 0.78, borderRadius: size * 0.12, borderWidth: filled ? Math.max(1.5, size * 0.035) : 0,
        borderColor: fg, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: fg, fontSize: size * 0.48, lineHeight: size * 0.62, fontFamily: zh[700] }}>{char}</Text>
      </View>
    </View>
  );
}

/** Stempel-Moment: das Siegel fällt aus der Höhe auf das Papier und federt nach (Signatur-Animation). */
export function Stamp({ char, size = 120, delay = 250 }: { char: string; size?: number; delay?: number }) {
  const scale = useSharedValue(2.4);
  const opacity = useSharedValue(0);
  useEffect(() => {
    const t = setTimeout(() => {
      opacity.set(withTiming(1, { duration: 120 }));
      scale.set(withSpring(1, { damping: 11, stiffness: 260, mass: 0.8 }));
      setTimeout(() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {}); }, 140);
    }, delay);
    return () => clearTimeout(t);
  }, [delay, opacity, scale]);
  const anim = useAnimatedStyle(() => ({ opacity: opacity.get(), transform: [{ scale: scale.get() }] }));
  return (
    <Animated.View style={anim} accessibilityRole="image" accessibilityLabel={`Siegel ${char}`}>
      <Seal char={char} size={size} />
    </Animated.View>
  );
}

export function Row({ children, gap = 12, style }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  btn: { minHeight: 60, borderRadius: radius.m, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingHorizontal: 14, borderBottomWidth: 4 },
});

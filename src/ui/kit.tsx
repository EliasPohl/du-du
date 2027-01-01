import * as Haptics from 'expo-haptics';
import { NavigationContext } from 'expo-router/react-navigation';
import { useContext, useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ContextType, type ReactNode } from 'react';
import { AccessibilityInfo, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, useWindowDimensions, View, type ScrollViewInstance, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconSet } from './icon-set';
import { hyphens, lineFor, MAX_SCALE, useLargeText, useLayout, useRoomBelow } from './layout';
import { font, radius, touch, type, useTheme, zh, type TypeName, type Weight } from './theme';
import { useKeyboardHeight } from './use-keyboard';

// Bausteine der Oberfläche. Regeln dazu: wissen/gestaltung.md

// Haptik nur bei wichtigen Momenten (richtig, fertig, Siegel), nicht bei jedem Antippen (Feedback Elias 18.12.,
// app-guidelines-ux-ui.md: „nicht bei jeder Aktion“).
export const success = () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

/** Platz rechts oben für den Feedback-Knopf der Web-Version (feedback-tab.tsx). In der App gibt es ihn nicht, am Laptop steht er im Menü. */
export function useHeaderGap() {
  const { wide } = useLayout();
  return Platform.OS === 'web' && !wide ? 44 : 0;
}

/** Zwei Spalten am Laptop, sonst alles untereinander. `ratio`: Breite links im Verhältnis zu rechts. */
export function Columns({ left, right, ratio = 1, gap = 24 }: { left: ReactNode; right: ReactNode; ratio?: number; gap?: number }) {
  const { wide } = useLayout();
  return (
    <View style={wide ? { flexDirection: 'row', gap: 32, alignItems: 'flex-start' } : { gap }}>
      <View style={[{ gap }, wide && { flex: ratio, minWidth: 0 }]}>{left}</View>
      <View style={[{ gap }, wide && { flex: 1, minWidth: 0 }]}>{right}</View>
    </View>
  );
}

export type IconName = ComponentProps<typeof IconSet>['name'];
/** Für die Vorlesefunktion unsichtbar: Was ein Symbol sagt, steht im Text daneben oder im Namen des Knopfs. */
export function Icon({ name, size = 24, color }: { name: IconName; size?: number; color?: string }) {
  const { c } = useTheme();
  return <IconSet aria-hidden name={name} size={size} color={color ?? c.ink} />;
}

/** Ist der Bildschirm schon verlassen? Reiter zählen nicht mit: Beim Wischen sind kurz zwei zu sehen, und beide sollen reagieren. */
const isLeft = (screen: ContextType<typeof NavigationContext>) => (screen?.getState().type === 'tab' ? screen.getParent() : screen)?.isFocused() === false;

/** Handy: sobald es wieder Luft hat, also alles neu gezeichnet ist. Im Browser kommt jeder Klick einzeln an, da genügt die laufende Aufgabe. */
const whenIdle = (then: () => void) => { if (Platform.OS === 'web') setTimeout(then, 0); else requestIdleCallback(then, { timeout: 500 }); };

/**
 * Wer doppelt tippt, meint einmal. Der zweite Tipp zählt nicht, solange auf den ersten noch nichts neu gezeichnet ist: Dann hängt am Knopf
 * noch dieselbe Aktion. Er zählt auch nicht, wenn der erste schon weitergeblättert hat und nur das alte Bild noch dasteht. Sonst ginge
 * eine Geschichte zweimal auf.
 */
function useOnce(onPress?: () => void) {
  const screen = useContext(NavigationContext), ran = useRef<() => void>(undefined);
  return onPress && (() => {
    if (ran.current === onPress || isLeft(screen)) return;
    ran.current = onPress;
    whenIdle(() => { ran.current = undefined; });
    onPress();
  });
}

/**
 * Drückbare Fläche. Beim Drücken legt sich kurz eine leichte Tönung darüber (Material 3: Zustandsebene).
 * Kein Schrumpfen, keine Vibration: ruhig, aber sofort sichtbar. `quiet` lässt auch die Tönung weg, für Auswahlfelder,
 * deren Markierung selbst schon die Rückmeldung ist (Segmented, ToggleBar).
 */
export function PressableScale({ children, onPress, onLongPress, style, disabled, label, role = 'button', testID, checked, selected, quiet, touchOnly }: {
  children: ReactNode; onPress?: () => void; onLongPress?: () => void; style?: StyleProp<ViewStyle>;
  disabled?: boolean; label?: string; role?: 'button' | 'link' | 'tab' | 'radio' | 'checkbox' | 'switch'; testID?: string;
  /** Für Auswahlfelder: Screenreader sagen „ausgewählt“. */
  checked?: boolean;
  /** Für Menüpunkte (role „tab“). */
  selected?: boolean;
  quiet?: boolean;
  /** Nur für den Finger: Die Vorlesefunktion liest den Inhalt einzeln vor, statt ihn hinter einer Taste zu verstecken. */
  touchOnly?: boolean;
}) {
  const { c } = useTheme();
  const press = useOnce(onPress);
  const p = useSharedValue(0);
  const layer = useAnimatedStyle(() => ({ opacity: p.get() * 0.06 }));
  const r = StyleSheet.flatten(style)?.borderRadius;
  return (
    <Pressable
      accessible={!touchOnly} tabIndex={touchOnly ? -1 : undefined} accessibilityRole={touchOnly ? undefined : role} accessibilityLabel={label} testID={testID}
      aria-checked={checked} aria-selected={selected} aria-disabled={disabled}
      disabled={disabled}
      onPressIn={quiet ? undefined : () => { p.set(withTiming(1, { duration: 60 })); }}
      onPressOut={quiet ? undefined : () => { p.set(withTiming(0, { duration: 160 })); }}
      // Maus über dem Element: halbe Tönung, damit man sieht, was sich anklicken lässt (nur Web, Touch löst das nicht aus).
      onHoverIn={quiet ? undefined : () => { p.set(withTiming(0.6, { duration: 100 })); }}
      onHoverOut={quiet ? undefined : () => { p.set(withTiming(0, { duration: 160 })); }}
      onPress={press} onLongPress={onLongPress}
      style={style}>
      {children}
      {!quiet && <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: c.ink, borderRadius: r }, layer]} />}
    </Pressable>
  );
}

export function Screen({ children, scroll = true, pad = true, edges = ['top', 'left', 'right'] }: {
  children: ReactNode; scroll?: boolean; pad?: boolean; edges?: ('top' | 'bottom' | 'left' | 'right')[];
}) {
  const { c } = useTheme();
  const keyboard = useKeyboardHeight();
  // Ohne unteren Rand läuft die Seite bis hinter die Leiste des Handys, darum am Ende genug Platz.
  const room = useRoomBelow(48);
  const inner = <View style={[pad && { padding: 20, paddingBottom: edges.includes('bottom') ? 48 : room }, { gap: 24 }]}>{children}</View>;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }} edges={edges}>
      {/* Ist die Tastatur offen, reicht ein Tippen auf einen Knopf, und das Leere darunter macht ihr Platz. Auf dem iPhone, das keine
          Zurück-Taste hat, schiebt man sie nach unten weg. */}
      {scroll ? <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">{inner}</ScrollView> : <View style={{ flex: 1 }}>{inner}</View>}
      <View style={{ height: keyboard }} />
    </SafeAreaView>
  );
}

/** Leiste am unteren Rand für das, womit es weitergeht: bleibt stehen, während der Inhalt darüber rollt. */
export function BottomBar({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <Row gap={8} style={[{ padding: 12, backgroundColor: c.paper, shadowColor: c.shadow, shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: -4 }, elevation: 8 }, style]}>
      {children}
      {/* Die Fläche reicht bis zum Rand des Bildschirms. Sonst fiele der Schatten auf den Streifen mit der Leiste des Handys. */}
      <View style={{ position: 'absolute', bottom: -bottom, left: 0, right: 0, height: bottom, backgroundColor: c.paper }} />
    </Row>
  );
}

/** Überschriften, damit man mit der Vorlesefunktion von einer zur nächsten springen kann. Die Ebene gibt es nur im Browser. */
const HEADING: Partial<Record<TypeName, object>> = Object.fromEntries(([['display', 1], ['title', 2], ['heading', 2]] as const)
  .map(([variant, level]) => [variant, { role: 'heading', ...(Platform.OS === 'web' && { 'aria-level': level }) }]));
/** Im Browser: Hier steht Chinesisch. Sonst liest eine deutsche Stimme die Zeichen vor. */
export const CHINESE = Platform.OS === 'web' ? { lang: 'zh-Hans' } : {};

type WeightStr = '400' | '500' | '600' | '700' | '800';
export function T({ children, size, weight, variant = 'body', color, center, style, lines, heading = true, hyphenate }: {
  children: ReactNode; size?: number; weight?: WeightStr; variant?: TypeName;
  color?: string; center?: boolean; style?: StyleProp<TextStyle>; lines?: number;
  /** false = großer Text, der keine Überschrift ist (Preis, Pinyin). */
  heading?: boolean;
  /** Für schmale Kacheln: Android darf lange Wörter trennen, auch bei normaler Schrift. */
  hyphenate?: boolean;
}) {
  const { c } = useTheme();
  const v = type[variant];
  const fs = size ?? v.size;
  const w = (weight ? Number(weight) : v.weight) as Weight;
  return (
    <Text {...(heading && HEADING[variant])} numberOfLines={lines} maxFontSizeMultiplier={MAX_SCALE} android_hyphenationFrequency={hyphenate ? 'normal' : hyphens()}
      style={[{ fontSize: fs, fontFamily: font[w], color: color ?? c.ink, lineHeight: lineFor(fs, fs >= 24 ? 1.25 : 1.4),
      letterSpacing: fs >= 24 ? -0.4 : fs >= 20 ? -0.2 : 0 }, center && { textAlign: 'center' }, style]}>
      {children}
    </Text>
  );
}

/**
 * Sagt an, was sich gerade geändert hat, zum Beispiel das Ergebnis beim Nachsprechen. Sonst müsste man danach suchen.
 * Zu sehen ist davon nichts. Android und Browser lesen den Text vor, sobald er wechselt, das iPhone braucht eine eigene Ansage.
 * Ohne Text ist auf Android dort kein Halt, sonst bliebe TalkBack auf einer leeren Stelle stehen.
 */
export function Announce({ text }: { text: string }) {
  useEffect(() => { if (Platform.OS === 'ios' && text) AccessibilityInfo.announceForAccessibility(text); }, [text]);
  if (Platform.OS === 'ios') return null;
  const hidden: ViewStyle = { position: 'absolute', width: 1, height: 1, overflow: 'hidden' };
  if (Platform.OS === 'android') return <View aria-live="polite" accessible={!!text} accessibilityLabel={text} style={hidden} />;
  return (
    <View aria-live="polite" testID="ansage" style={hidden}>
      <Text style={{ width: 400, color: 'transparent' }}>{text}</Text>
    </View>
  );
}

/** Chinesischer Text in der Song-Schrift. size in sp, wird nicht mit der Zeichengröße skaliert (dafür hz() nutzen). */
export function Hz({ children, size = 28, bold, color, center, style, lines }: {
  children: ReactNode; size?: number; bold?: boolean; color?: string; center?: boolean; style?: StyleProp<TextStyle>; lines?: number;
}) {
  const { c } = useTheme();
  return (
    <Text {...CHINESE} numberOfLines={lines} maxFontSizeMultiplier={MAX_SCALE}
      style={[{ fontSize: size, fontFamily: zh[bold ? 700 : 500], color: color ?? c.ink, lineHeight: lineFor(size, 1.45) },
      center && { textAlign: 'center' }, style]}>
      {children}
    </Text>
  );
}

/** Knopf: flach, ohne Rand. primary = rot (eine Hauptaktion je Bildschirm), secondary = ruhige Fläche. */
export function Button({ title, onPress, kind = 'primary', icon, iconOnly, disabled, style, testID }: {
  title: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'light'; icon?: IconName;
  /** Nur das Symbol zeigen, `title` bleibt Name für Screenreader und Tests. Für Knöpfe mit wechselnder Beschriftung. */
  iconOnly?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>; testID?: string;
}) {
  const { c } = useTheme();
  const large = useLargeText();
  const bg = kind === 'primary' ? c.redFill : kind === 'light' ? c.raised : c.card;
  const fg = kind === 'primary' ? c.onRed : kind === 'light' ? c.red : c.ink;
  return (
    <PressableScale onPress={onPress} disabled={disabled} label={title} testID={testID}
      style={[styles.btn, iconOnly && styles.btnIcon, { backgroundColor: bg, opacity: disabled ? 0.4 : 1 }, style]}>
      {icon && <Icon name={icon} size={iconOnly ? 28 : 22} color={fg} />}
      {!iconOnly && (
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={large ? 0.6 : 0.8} maxFontSizeMultiplier={MAX_SCALE}
          style={{ color: fg, fontSize: 18, fontFamily: font[700], flexShrink: 1, letterSpacing: -0.1 }}>{title}</Text>
      )}
    </PressableScale>
  );
}

/**
 * Runder Pfeil „Nach oben“ unten rechts in langen Listen, erst nach einem Stück Scrollen sichtbar
 * (wie Google Play, Gmail). Dazu bringt erneutes Antippen des aktiven Tabs nach oben (useScrollToTop).
 */
export function ToTop({ visible, onPress, testID = 'to-top' }: { visible: boolean; onPress: () => void; testID?: string }) {
  const { c } = useTheme();
  if (!visible) return null;
  return (
    <PressableScale label="Nach oben" testID={testID} onPress={onPress}
      style={{ position: 'absolute', right: 16, bottom: 16, width: 56, height: 56, borderRadius: 28, backgroundColor: c.raised,
        alignItems: 'center', justifyContent: 'center', shadowColor: c.shadow, shadowOpacity: 0.18, shadowRadius: 10,
        shadowOffset: { width: 0, height: 3 }, elevation: 4 }}>
      <Icon name="arrow-up" size={26} color={c.ink} />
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

export function Card({ children, style, onPress, label, testID, chosen, touchOnly }: {
  children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; label?: string; testID?: string; touchOnly?: boolean;
  /** Für Karten, aus denen man eine wählt: Die Vorlesefunktion sagt, welche es ist. */
  chosen?: boolean;
}) {
  const { c } = useTheme();
  const s = [{ backgroundColor: c.card, borderRadius: radius.l, padding: 18 }, style];
  if (!onPress) return <View style={s}>{children}</View>;
  return (
    <PressableScale onPress={onPress} label={label} testID={testID} style={s} role={chosen === undefined ? 'button' : 'radio'} checked={chosen} touchOnly={touchOnly}>
      {children}
    </PressableScale>
  );
}

/** Filter oder Umschalter. Gewählt = Tusche (dunkel), nicht Rot: Rot bleibt der Hauptaktion vorbehalten. */
export function Chip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress?: () => void; icon?: IconName }) {
  const { c } = useTheme();
  const fg = active ? c.paper : c.ink;
  const style: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, minHeight: touch.min, borderRadius: radius.s + 4,
    backgroundColor: active ? c.ink : c.card };
  const body = (
    <>
      {icon && <Icon name={icon} size={20} color={active ? c.paper : c.soft} />}
      <Text maxFontSizeMultiplier={MAX_SCALE} style={{ color: fg, fontFamily: font[600], fontSize: 16 }}>{label}</Text>
    </>
  );
  // Ohne Aktion ist es ein Schild und kein Knopf.
  if (!onPress) return <View style={style}>{body}</View>;
  return <PressableScale onPress={onPress} label={label} role={active === undefined ? 'button' : 'checkbox'} checked={active} style={style}>{body}</PressableScale>;
}

/** Leiste mit Umschaltern in einer Zeile (z. B. Pinyin, Deutsch, Langsam). Eingeschaltet = hervorgehoben. */
export function ToggleBar({ items }: { items: { label: string; on: boolean; onPress: () => void }[] }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', borderRadius: radius.s + 4, backgroundColor: c.card, padding: 4, gap: 4 }}>
      {/* Schlüssel ist der Platz, nicht die Beschriftung: „Pinyin“ wechselt den Namen und verlöre sonst den Fokus. */}
      {items.map((it, i) => (
        <PressableScale key={i} role="checkbox" quiet checked={it.on} label={it.label} onPress={it.onPress}
          style={{ flex: 1, minHeight: touch.min, borderRadius: radius.s, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4,
            backgroundColor: it.on ? c.raised : 'transparent', shadowColor: c.shadow, shadowOpacity: it.on ? 0.1 : 0, shadowRadius: 6,
            shadowOffset: { width: 0, height: 2 }, elevation: it.on ? 2 : 0 }}>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} maxFontSizeMultiplier={MAX_SCALE}
            style={{ fontFamily: font[it.on ? 700 : 600], fontSize: 16, color: it.on ? c.ink : c.soft }}>{it.label}</Text>
        </PressableScale>
      ))}
    </View>
  );
}

/**
 * Auswahl aus wenigen Möglichkeiten. Die Markierung gleitet kurz und ohne Nachfedern zur gewählten Option.
 * Sie bewegt sich sofort beim Antippen; die eigentliche Änderung (onChange) folgt einen Moment später, damit
 * aufwendiges Neuzeichnen anderer Bildschirme (z. B. neue HSK-Stufe) die Bewegung nicht aufhält.
 * Bei großer Systemschrift passen drei Wörter nicht nebeneinander, dann stehen sie untereinander. Einzelne Ziffern passen immer.
 */
export function Segmented<V extends string | number>({ options, value, onChange }: {
  options: { value: V; label: string; a11y?: string }[]; value: V; onChange: (v: V) => void;
}) {
  const { c } = useTheme();
  const stacked = useLargeText() && options.length > 2 && options.some((o) => o.label.length > 2);
  const [box, setBox] = useState({ width: 0, height: 0 });
  // Angezeigte Wahl: folgt dem Finger sofort, sonst dem Wert von außen.
  const [shown, setShown] = useState(value);
  const [seen, setSeen] = useState(value);
  if (seen !== value) { setSeen(value); setShown(value); }
  const pad = 4;
  const seg = Math.max(0, (stacked ? box.height : box.width) - pad * 2) / options.length;
  const found = options.findIndex((o) => o.value === shown);
  const idx = Math.max(0, found);
  const at = useSharedValue(0);
  const placed = useRef(0);
  useEffect(() => {
    if (!seg) return;
    // Erste Messung oder neue Größe: ohne Bewegung hinsetzen. Sonst kurz gleiten (200 ms, bremst aus, kein Federn).
    if (placed.current !== seg) { placed.current = seg; at.set(idx * seg); return; }
    at.set(withTiming(idx * seg, { duration: 200, easing: Easing.out(Easing.cubic) }));
  }, [idx, seg, at]);
  const pending = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(pending.current), []);
  const choose = (v: V) => {
    if (v === shown) return;
    setShown(v);
    clearTimeout(pending.current);
    pending.current = setTimeout(() => onChange(v), 40);
  };
  const thumb = useAnimatedStyle(() => ({ transform: [stacked ? { translateY: at.get() } : { translateX: at.get() }] }));
  return (
    <View accessibilityRole="radiogroup" onLayout={(e) => setBox(e.nativeEvent.layout)}
      style={{ flexDirection: stacked ? 'column' : 'row', borderRadius: radius.s + 4, backgroundColor: c.card, padding: pad }}>
      {seg > 0 && found >= 0 && (
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: pad, top: pad, ...(stacked ? { right: pad, height: seg } : { bottom: pad, width: seg }),
          borderRadius: radius.s, backgroundColor: c.raised, shadowColor: c.shadow, shadowOpacity: 0.12, shadowRadius: 6,
          shadowOffset: { width: 0, height: 2 }, elevation: 2 }, thumb]} />
      )}
      {options.map((o) => {
        const on = o.value === shown;
        return (
          <PressableScale key={String(o.value)} role="radio" quiet checked={on} label={o.a11y ?? o.label} onPress={() => choose(o.value)}
            style={{ flex: stacked ? undefined : 1, minHeight: touch.min, alignItems: 'center', justifyContent: 'center' }}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} maxFontSizeMultiplier={MAX_SCALE}
              style={{ fontFamily: font[on ? 700 : 600], fontSize: 16, color: on ? c.ink : c.soft }}>{o.label}</Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

/** Text für die Vorlesefunktion aus mehreren Zeilen, zum Beispiel Titel und Untertitel. Der Punkt dazwischen macht eine kurze Pause. */
export const spoken = (first: string, ...more: (string | undefined)[]): string =>
  more.reduce<string>((all, line) => (line ? `${all}${/[.!?…。！？][”“»"]?$/.test(all) ? '' : '.'} ${line}` : all), first);

/**
 * Halt für die Vorlesefunktion des Handys: Sie liest `name`, zu sehen ist davon nichts. Er liegt hinter den Wörtern, für die er spricht.
 * Mit `accessible` an den Wörtern selbst wäre er bei sehr großer Schrift höher als der Bildschirm. Dann rückt Android ihn beim Wischen zurecht,
 * und TalkBack springt dabei zurück zur ersten Taste. Darum ist er höchstens ein Drittel des Fensters hoch.
 */
export function SpokenStop({ name }: { name: string }) {
  const { height } = useWindowDimensions();
  return <View accessible role="group" accessibilityLabel={name} style={[StyleSheet.absoluteFill, { maxHeight: height / 3 }]} />;
}

type ItemLook = { icon?: IconName; iconColor?: string; iconBg?: string; title: string; subtitle?: string };

/**
 * Zeile mit Schalter. Die ganze Zeile schaltet um, denn der Schalter allein ist kleiner als 48 dp. Er ist hier nur Bild: Finger,
 * Tastatur und Screenreader bedienen die Zeile. Ohne activeThumbColor malt der Browser den Knopf grün.
 */
export function SwitchItem({ value, onChange, testID, ...item }: ItemLook & { value: boolean; onChange: (v: boolean) => void; testID?: string }) {
  const { c } = useTheme();
  return (
    // „Aus“ sagt die Vorlesefunktion beim Schalter von selbst.
    <PressableScale role="switch" checked={value} label={spoken(item.title, item.subtitle === 'Aus' ? undefined : item.subtitle)} onPress={() => onChange(!value)} testID={testID}>
      <ListItem {...item} right={(
        <View pointerEvents="none" aria-hidden>
          <Switch value={value} trackColor={{ true: c.redFill, false: c.line }} thumbColor="#ffffff"
            {...(Platform.OS === 'web' ? { disabled: true, activeThumbColor: '#ffffff' } : {})} />
        </View>
      )} />
    </PressableScale>
  );
}

export function ListItem({ icon, iconColor, iconBg, title, subtitle, right, onPress }: ItemLook & { right?: ReactNode; onPress?: () => void }) {
  const { c } = useTheme();
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingVertical: 10 }}>
      {icon && (
        <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: iconBg ?? c.goldBg }}>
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
  // Ein eigener Name ersetzt auf Android alles, was in der Zeile steht. Darum gehört der Untertitel hinein.
  return onPress ? <PressableScale onPress={onPress} label={spoken(title, subtitle)}>{body}</PressableScale> : body;
}

/** Abschnitt mit Überschrift und Karte. */
export function Section({ title, children, hint }: { title: string; children: ReactNode; hint?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <T variant="heading" style={{ marginLeft: 4, marginTop: 12 }}>{title}</T>
      <Card style={{ paddingVertical: 8, gap: 4 }}>{children}</Card>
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

/** `label` sagt der Vorlesefunktion, was der Balken zeigt, zum Beispiel „Satz 3 von 7“. */
export function ProgressBar({ value, label, color, height = 10 }: { value: number; label: string; color?: string; height?: number }) {
  const { c } = useTheme();
  const w = useSharedValue(0);
  useEffect(() => { w.set(withTiming(Math.max(0, Math.min(1, value)), { duration: 600 })); }, [value, w]);
  const anim = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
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
  const red = color ?? (filled ? c.redFill : c.red);
  const fg = filled ? c.onRed : red;
  return (
    <View aria-hidden style={{ width: size, height: size, borderTopLeftRadius: size * 0.2, borderTopRightRadius: size * 0.26,
      borderBottomRightRadius: size * 0.18, borderBottomLeftRadius: size * 0.24, backgroundColor: filled ? red : 'transparent',
      borderWidth: filled ? 0 : Math.max(1.5, size * 0.035), borderColor: red, borderStyle: dashed ? 'dashed' : 'solid',
      alignItems: 'center', justifyContent: 'center', transform: [{ rotate: filled ? '-3deg' : '0deg' }] }}>
      <View style={{ width: size * 0.78, height: size * 0.78, borderRadius: size * 0.12, borderWidth: filled ? Math.max(1.5, size * 0.035) : 0,
        borderColor: fg, alignItems: 'center', justifyContent: 'center' }}>
        <Text allowFontScaling={false} style={{ color: fg, fontSize: size * 0.48, lineHeight: size * 0.62, fontFamily: zh[700] }}>{char}</Text>
      </View>
    </View>
  );
}

/**
 * Für ein `ScrollView`, in dem nur der Inhalt wechselt: Ändert sich `what`, steht die Seite wieder oben. Wer bis zu den Knöpfen gerollt ist,
 * sähe den nächsten Satz sonst nicht, er begänne über dem Bildrand.
 */
export function useFromTop(what: string | number) {
  const ref = useRef<ScrollViewInstance>(null), before = useRef(what);
  useLayoutEffect(() => {
    if (before.current === what) return;
    before.current = what;
    ref.current?.scrollTo({ y: 0, animated: false });
  }, [what]);
  return ref;
}

/**
 * Blendet den Inhalt beim Erscheinen sanft ein, mit `rise` von etwas weiter unten. Bewusst nicht mit `entering` von Reanimated: Wächst
 * der Inhalt während des Einblendens (ein Text bricht um), geht die neue Höhe dort auf dem Handy verloren und die Karte liegt über der
 * nächsten (Issue #134). Hier ändern sich nur Deckkraft und Versatz, den Platz berechnet React Native selbst.
 */
export function Appear({ children, style, delay = 0, duration = 300, rise = 0 }: {
  children: ReactNode; style?: StyleProp<ViewStyle>; delay?: number; duration?: number; rise?: number;
}) {
  const p = useSharedValue(0);
  useEffect(() => { p.set(withDelay(delay, withTiming(1, { duration }))); }, [p, delay, duration]);
  const look = useAnimatedStyle(() => ({ opacity: p.get(), transform: [{ translateY: (1 - p.get()) * rise }] }));
  return <Animated.View style={[style, look]}>{children}</Animated.View>;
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
    <Animated.View style={anim} accessible accessibilityRole="image" accessibilityLabel={`Siegel ${char}`}>
      <Seal char={char} size={size} />
    </Animated.View>
  );
}

export function Row({ children, gap = 12, style, apart }: {
  children: ReactNode; gap?: number; style?: StyleProp<ViewStyle>;
  /** Eins links, eins rechts. Reicht die Breite bei großer Schrift nicht, rutscht das zweite darunter. */
  apart?: boolean;
}) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, apart && { justifyContent: 'space-between', flexWrap: 'wrap', rowGap: 0 }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  btn: { minHeight: 56, borderRadius: radius.m, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingHorizontal: 18 },
  btnIcon: { width: 72, paddingHorizontal: 0 },
});

// Strichfolge: zeichnet jedes Schriftzeichen Strich für Strich, wie Pleco, Skritter und hanzi-writer.
// Technik wie hanzi-writer: jeder Strich ist auf seinen Umriss beschnitten (ClipPath), darin läuft eine
// dicke Linie entlang der Mittellinie. Ein einziger Zeitwert treibt alle Striche, das bleibt auch auf
// schwachen Handys flüssig, weil nur Zahlen auf dem UI-Thread rechnen.
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  cancelAnimation, Easing, ReduceMotion, useAnimatedProps, useReducedMotion, useSharedValue, withTiming, type SharedValue,
} from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, Line, Path, Rect } from 'react-native-svg';

import { loadStrokes } from '@/lib/strokes';
import { medianLength, medianPath, timeline, type CharStrokes } from '@/lib/strokes-math';
import { Hz, IconButton, Row, T } from './kit';
import { useTheme } from './theme';

const APath = Animated.createAnimatedComponent(Path);
/** Breite der Zeichenlinie im 1024er-Raster; breiter als jeder Strich, der Umriss schneidet sie zu. */
const BRUSH = 200;
const PAUSE_CHARS = 500;
/** So lange blendet ein Strich ein, wenn am Handy die Animationen aus sind. */
const FADE = 150;

const isHan = (ch: string) => /\p{Script=Han}/u.test(ch);

/** data: undefined = lädt noch, null = keine Strichdaten (dann normales Schriftzeichen). */
interface Prepared { char: string; data: CharStrokes | null | undefined; lens: number[]; starts: number[]; durations: number[] }

function Stroke({ id, outline, median, len, start, duration, t, color, still }: {
  id: string; outline: string; median: string; len: number; start: number; duration: number; t: SharedValue<number>; color: string; still: boolean;
}) {
  const dash = len + BRUSH;
  const line = useAnimatedProps(() => {
    const p = still ? 0 : Math.min(1, Math.max(0, (t.get() - start) / duration));
    return { strokeDashoffset: dash * (1 - p), opacity: p > 0 ? 1 : 0 };
  });
  // Am Ende der echte Umriss: deckt auch Enden ab, die die Mittellinie nicht ganz erreicht.
  const full = useAnimatedProps(() => ({
    opacity: still ? Math.min(1, Math.max(0, (t.get() - start) / FADE)) : t.get() >= start + duration ? 1 : 0,
  }));
  return (
    <>
      <Defs>
        <ClipPath id={id}><Path d={outline} /></ClipPath>
      </Defs>
      <APath d={median} clipPath={`url(#${id})`} fill="none" stroke={color} strokeWidth={BRUSH}
        strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${dash} ${dash}`} animatedProps={line} />
      <APath d={outline} fill={color} animatedProps={full} />
    </>
  );
}

function CharBox({ item, index, size, t, still }: { item: Prepared; index: number; size: number; t: SharedValue<number>; still: boolean }) {
  const { c, hz } = useTheme();
  const grid = { stroke: c.line, strokeWidth: 6, strokeDasharray: '24 18' } as const;
  return (
    <View style={{ width: size, height: size, borderRadius: 14, backgroundColor: c.card, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
      {item.data ? (
        <Svg width={size} height={size} viewBox="0 0 1024 1024" accessible={false}>
          <Rect x={0} y={0} width={1024} height={1024} fill="none" />
          <Line x1={512} y1={0} x2={512} y2={1024} {...grid} />
          <Line x1={0} y1={512} x2={1024} y2={512} {...grid} />
          <Line x1={0} y1={0} x2={1024} y2={1024} {...grid} />
          <Line x1={1024} y1={0} x2={0} y2={1024} {...grid} />
          <G transform="translate(0, 900) scale(1, -1)">
            {item.data.strokes.map((d, i) => <Path key={`b${i}`} d={d} fill={c.line} />)}
            {item.data.strokes.map((d, i) => (
              <Stroke key={i} id={`so-${index}-${i}`} outline={d} median={medianPath(item.data!.medians[i])} len={item.lens[i]}
                start={item.starts[i]} duration={item.durations[i]} t={t} color={c.ink} still={still} />
            ))}
          </G>
        </Svg>
      ) : item.data === undefined ? null : (
        <Hz size={hz(Math.round(size * 0.55))}>{item.char}</Hz>
      )}
    </View>
  );
}

/**
 * Strichfolge eines Wortes. Spielt beim Öffnen einmal ab; Tippen auf „Nochmal“ wiederholt.
 * Sind am Handy die Animationen aus, erscheinen die Striche nacheinander, jeder ganz: Die Reihenfolge ist der Inhalt, nur das Ziehen fällt weg.
 */
/** `size`: feste Kachelgröße, z. B. so groß wie das Schreibfeld. */
export function StrokeOrder({ word, size: fixed }: { word: string; size?: number }) {
  const { c } = useTheme();
  const reduced = useReducedMotion();
  const chars = useMemo(() => [...word].filter(isHan), [word]);
  const [items, setItems] = useState<Prepared[] | null>(null);
  const t = useSharedValue(0);

  useEffect(() => {
    let alive = true;
    void Promise.all(chars.map((ch) => loadStrokes(ch).catch(() => null))).then((all) => {
      if (!alive) return;
      let offset = 0;
      setItems(all.map((data, k) => {
        const lens = data ? data.medians.map(medianLength) : [];
        const tl = timeline(lens);
        const starts = tl.starts.map((s) => s + offset);
        if (data) offset += tl.total + PAUSE_CHARS;
        return { char: chars[k], data, lens, starts, durations: tl.durations };
      }));
    });
    return () => { alive = false; };
  }, [chars]);

  const total = useMemo(() => {
    if (!items) return 0;
    return Math.max(0, ...items.flatMap((it) => it.starts.map((s, i) => s + it.durations[i])));
  }, [items]);

  const play = () => {
    cancelAnimation(t);
    t.set(0);
    // Never: Reanimated spränge sonst ohne Animationen gleich ans Ende. Hier läuft nur die Zeit, was sich bewegt, entscheidet `still`.
    t.set(withTiming(total, { duration: total, easing: Easing.linear, reduceMotion: ReduceMotion.Never }));
  };

  useEffect(() => {
    if (items) play();
    return () => cancelAnimation(t);
    // play hängt nur von items/total ab
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, total]);

  if (!chars.length) return null;
  const strokes = items?.reduce((n, it) => n + (it.data?.strokes.length ?? 0), 0) ?? 0;
  const count = strokes ? `, ${strokes} ${strokes === 1 ? 'Strich' : 'Striche'}` : '';
  const size = fixed ?? (chars.length === 1 ? 132 : chars.length === 2 ? 112 : chars.length === 3 ? 92 : 72);

  return (
    <View role="group" accessibilityLabel={`Strichfolge von ${word}${count}`} testID="strichfolge" style={{ gap: 8 }}>
      <Row gap={8} style={{ justifyContent: 'space-between' }}>
        {/* Der Name der Gruppe sagt dasselbe und dazu das Wort. TalkBack läse sonst beides vor. */}
        <View importantForAccessibility="no-hide-descendants" style={{ flexShrink: 1 }}>
          <T variant="label" color={c.soft}>Strichfolge{count}</T>
        </View>
        <IconButton icon="replay" label="Strichfolge nochmal zeigen" color={c.soft} onPress={play} />
      </Row>
      <Row gap={10} style={{ flexWrap: 'wrap' }}>
        {(items ?? chars.map((char) => ({ char, data: undefined, lens: [], starts: [], durations: [] }))).map((it, k) => (
          <CharBox key={k + it.char} item={it} index={k} size={size} t={t} still={reduced} />
        ))}
      </Row>
    </View>
  );
}

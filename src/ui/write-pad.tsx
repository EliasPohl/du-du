// Schreibfeld: ein Schriftzeichen Strich für Strich mit Finger oder Stift nachschreiben (wie Skritter, hanzi-writer).
// Jeder Strich wird beim Loslassen gegen die Mittellinie geprüft (src/lib/writing.ts). Richtig: der Strich
// erscheint sauber in Tusche. Falsch: kurze rote Spur und ein Hinweis; nach zwei Fehlversuchen leuchtet
// der gesuchte Strich auf.
import { useRef, useState } from 'react';
import { Platform, View, type GestureResponderEvent } from 'react-native';
import Svg, { G, Line, Path, Polyline } from 'react-native-svg';

import type { CharStrokes } from '@/lib/strokes-math';
import { feedbackText, HINT_AFTER, matchesLater, matchStroke, pathLength, toCharSpace, type Pt } from '@/lib/writing';
import { success, T } from './kit';
import { useTheme } from './theme';

/** Platz für die Zeile unter dem Feld: welcher Strich dran ist und warum einer nicht zählt. */
export const PAD_TEXT = 50;

export interface PadResult { mistakes: number; hints: number }

/** Eine von mehreren Berührungen, die zugleich auf dem Glas liegen können. */
type Touch = GestureResponderEvent['nativeEvent']['changedTouches'][number];
/** Kürzere Züge sind ein Versehen, etwa der Handballen auf dem Glas. */
const SHORTEST = 25;
/** Im Browser bleibt die Seite unter dem Feld stehen. Sonst schiebt ein Zug sie weg, und Finger und Hand zusammen vergrößern sie. */
const WEB_STILL = Platform.OS === 'web' ? ({ touchAction: 'none' } as object) : null;

/** `miss`: Fehlversuche am aktuellen Strich. */
const START = { done: 0, miss: 0, mistakes: 0, hints: 0 };

/** Für ein neues Zeichen oder „Von vorn“ das Feld mit neuem `key` einbauen; es hält seinen Stand selbst. */
export function WritePad({ data, size, template, onDone, onStroke }: {
  data: CharStrokes; size: number;
  /** Vorlage: alle Striche blass im Hintergrund. Ohne Vorlage aus dem Gedächtnis. */
  template: boolean;
  onDone: (r: PadResult) => void;
  onStroke?: (index: number) => void;
}) {
  const { c } = useTheme();
  const [{ done, miss }, show] = useState(START);
  // Der neueste Stand. Ist das Handy beschäftigt, kommen mehrere Striche auf einmal an, und React zeichnet erst danach neu.
  const now = useRef(START);
  const [live, setLive] = useState<Pt[]>([]);
  const [wrong, setWrong] = useState<Pt[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const points = useRef<Pt[]>([]);
  const pen = useRef<Touch['identifier'] | null>(null); // die Berührung, der der Strich folgt
  const field = useRef<Touch['target']>(undefined); // so heißt das Feld in den Berührungen
  const total = data.medians.length;
  const count = (change: Partial<typeof START>) => { now.current = { ...now.current, ...change }; show(now.current); };

  const finishStroke = (pts: Pt[]) => {
    const { done: index, miss: misses, mistakes, hints } = now.current;
    if (index >= total) return;
    const r = matchStroke(pts, data.medians[index]);
    if (r.ok) {
      const next = index + 1;
      count({ done: next, miss: 0 }); setWrong(null); setMessage(null);
      onStroke?.(next);
      if (next === total) { void success(); onDone({ mistakes, hints }); }
      return;
    }
    const m = misses + 1;
    count({ miss: m, mistakes: mistakes + 1, hints: hints + (m === HINT_AFTER ? 1 : 0) });
    setWrong(pts);
    setMessage(feedbackText(r.reason, matchesLater(pts, data.medians, index) >= 0));
  };

  // Eigene Touch-Steuerung statt PanResponder: der Strich gehört ganz dem Feld, nichts scrollt oder wischt mit.
  // Beim Schreiben am Tablet liegt oft die Hand auf. React Native meldet dem Feld auch ihre Bewegungen, selbst wenn sie daneben liegt.
  // Der Strich folgt darum einer einzigen Berührung. Eine zweite auf dem Feld löst sie nur ab, solange die erste noch nichts geschrieben hat.
  const at = (t: Touch) => toCharSpace(t.locationX, t.locationY, size);
  const draw = (pts: Pt[]) => { points.current = pts; setLive(pts); };
  const begin = (t: Touch) => { pen.current = t.identifier; draw([at(t)]); setWrong(null); };
  const end = () => {
    if (pen.current === null) return;
    const pts = points.current;
    pen.current = null;
    draw([]);
    finishStroke(pts);
  };
  const mine = (e: GestureResponderEvent) => e.nativeEvent.changedTouches.find((t) => t.identifier === pen.current);
  const touch = {
    onStartShouldSetResponder: () => done < total,
    onMoveShouldSetResponder: () => done < total,
    onResponderTerminationRequest: () => false,
    onResponderGrant: (e: GestureResponderEvent) => { const t = e.nativeEvent.changedTouches[0]; field.current = t.target; begin(t); },
    // Kommt für jede Berührung, auch für die erste gleich nach onResponderGrant.
    onResponderStart: (e: GestureResponderEvent) => {
      const t = e.nativeEvent.changedTouches[0];
      if (done < total && t.target === field.current && t.identifier !== pen.current && pathLength(points.current) < SHORTEST) begin(t);
    },
    onResponderMove: (e: GestureResponderEvent) => {
      const t = mine(e);
      if (!t) return;
      const p = at(t), last = points.current[points.current.length - 1];
      if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < 8) return;
      draw([...points.current, p]);
    },
    onResponderEnd: (e: GestureResponderEvent) => { if (mine(e)) end(); },
    onResponderRelease: end,
    onResponderTerminate: () => { pen.current = null; draw([]); },
  };

  const grid = { stroke: c.line, strokeWidth: 6, strokeDasharray: '24 18' } as const;
  const poly = (pts: Pt[]) => pts.map(([x, y]) => `${x},${y}`).join(' ');
  const hint = miss >= HINT_AFTER && done < total;

  return (
    <View style={{ gap: 10, alignItems: 'center' }}>
      <View {...touch} testID="write-pad" accessible role="img" accessibilityLabel="Schreibfeld" accessibilityHint="Mit Finger oder Stift den nächsten Strich ziehen"
        style={[WEB_STILL, { width: size, height: size, borderRadius: 18, backgroundColor: c.card, overflow: 'hidden' }]}>
        <Svg width={size} height={size} viewBox="0 0 1024 1024" pointerEvents="none">
          <Line x1={512} y1={0} x2={512} y2={1024} {...grid} />
          <Line x1={0} y1={512} x2={1024} y2={512} {...grid} />
          <Line x1={0} y1={0} x2={1024} y2={1024} {...grid} />
          <Line x1={1024} y1={0} x2={0} y2={1024} {...grid} />
          <G transform="translate(0, 900) scale(1, -1)">
            {template && data.strokes.map((d, i) => i >= done && <Path key={`t${i}`} d={d} fill={c.line} />)}
            {hint && <Path d={data.strokes[done]} fill={c.red} opacity={0.35} />}
            {data.strokes.slice(0, done).map((d, i) => <Path key={`d${i}`} d={d} fill={c.ink} />)}
            {wrong && wrong.length > 1 && (
              <Polyline points={poly(wrong)} fill="none" stroke={c.red} strokeWidth={36} strokeLinecap="round" strokeLinejoin="round" opacity={0.55} />
            )}
            {live.length > 1 && (
              <Polyline points={poly(live)} fill="none" stroke={c.ink} strokeWidth={44} strokeLinecap="round" strokeLinejoin="round" />
            )}
          </G>
        </Svg>
      </View>
      <View testID="write-message" style={{ minHeight: PAD_TEXT - 10, justifyContent: 'center', width: Math.max(size, 280) }}>
        <T variant="small" center color={message ? c.red : c.soft}>
          {message ?? (done < total ? `Strich ${done + 1} von ${data.strokes.length}` : 'Fertig')}
        </T>
      </View>
    </View>
  );
}

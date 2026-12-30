// Schreibfeld: ein Schriftzeichen Strich für Strich mit Finger oder Stift nachschreiben (wie Skritter, hanzi-writer).
// Jeder Strich wird beim Loslassen gegen die Mittellinie geprüft (src/lib/writing.ts). Richtig: der Strich
// erscheint sauber in Tusche. Falsch: kurze rote Spur und ein Hinweis; nach zwei Fehlversuchen leuchtet
// der gesuchte Strich auf.
import { useRef, useState } from 'react';
import { View, type GestureResponderEvent } from 'react-native';
import Svg, { G, Line, Path, Polyline } from 'react-native-svg';

import type { CharStrokes } from '@/lib/strokes-math';
import { feedbackText, HINT_AFTER, matchesLater, matchStroke, toCharSpace, type Pt } from '@/lib/writing';
import { success, T } from './kit';
import { useTheme } from './theme';

/** Platz für die Zeile unter dem Feld: welcher Strich dran ist und warum einer nicht zählt. */
export const PAD_TEXT = 50;

export interface PadResult { mistakes: number; hints: number }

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
      if (next === total) { success(); onDone({ mistakes, hints }); }
      return;
    }
    const m = misses + 1;
    count({ miss: m, mistakes: mistakes + 1, hints: hints + (m === HINT_AFTER ? 1 : 0) });
    setWrong(pts);
    setMessage(feedbackText(r.reason, matchesLater(pts, data.medians, index) >= 0));
  };

  // Eigene Touch-Steuerung statt PanResponder: der Strich gehört ganz dem Feld, nichts scrollt oder wischt mit.
  const at = (e: GestureResponderEvent) => toCharSpace(e.nativeEvent.locationX, e.nativeEvent.locationY, size);
  const touch = {
    onStartShouldSetResponder: () => done < total,
    onMoveShouldSetResponder: () => done < total,
    onResponderTerminationRequest: () => false,
    onResponderGrant: (e: GestureResponderEvent) => {
      const p = at(e);
      points.current = [p];
      setLive([p]);
      setWrong(null);
    },
    onResponderMove: (e: GestureResponderEvent) => {
      const p = at(e);
      const last = points.current[points.current.length - 1];
      if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < 8) return;
      points.current = [...points.current, p];
      setLive(points.current);
    },
    onResponderRelease: () => {
      const pts = points.current;
      points.current = [];
      setLive([]);
      finishStroke(pts);
    },
    onResponderTerminate: () => { points.current = []; setLive([]); },
  };

  const grid = { stroke: c.line, strokeWidth: 6, strokeDasharray: '24 18' } as const;
  const poly = (pts: Pt[]) => pts.map(([x, y]) => `${x},${y}`).join(' ');
  const hint = miss >= HINT_AFTER && done < total;

  return (
    <View style={{ gap: 10, alignItems: 'center' }}>
      <View {...touch} testID="write-pad" accessible role="img" accessibilityLabel="Schreibfeld" accessibilityHint="Mit Finger oder Stift den nächsten Strich ziehen"
        style={{ width: size, height: size, borderRadius: 18, backgroundColor: c.card, overflow: 'hidden' }}>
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

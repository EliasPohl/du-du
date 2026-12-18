// Lange Listen (Wörter, Schreiben): schwebender Knopf „A–Z“ öffnet ein Blatt mit großen
// Buchstaben-Kacheln, darüber „Nach oben“, sobald man ein Stück gescrollt hat. Große Tippflächen statt
// einer schmalen Buchstabenleiste am Rand (die wäre für ältere Finger zu klein, gestaltung.md: 48 dp).
import { useCallback, useMemo, useState, type RefObject } from 'react';
import { Text, View, type NativeScrollEvent, type NativeSyntheticEvent, type SectionList } from 'react-native';
import { Button, Icon, PressableScale, T } from './kit';
import { Sheet } from './theme-sheet';
import { font, useTheme } from './theme';

export interface LetterCount { letter: string; count: number }

/** Ab so vielen Wörtern lohnt sich das Springen. */
export const JUMP_FROM = 40;

export function LetterJump({ letters, onPick, showTop, onTop, current, id = 'jump' }: {
  /** Vorsilbe der testIDs (beide Tabs sind gleichzeitig geladen). */
  id?: string; letters: LetterCount[]; onPick: (letter: string | null) => void; showTop: boolean; onTop: () => void; current?: string | null;
}) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const float = { shadowColor: c.shadow, shadowOpacity: 0.18, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 4 } as const;
  return (
    <>
      <View pointerEvents="box-none" style={{ position: 'absolute', right: 16, bottom: 16, alignItems: 'center', gap: 12 }}>
        {showTop && (
          <PressableScale label="Nach oben" testID={`${id}-top`} onPress={onTop}
            style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.raised, alignItems: 'center', justifyContent: 'center', ...float }}>
            <Icon name="arrow-up" size={24} color={c.ink} />
          </PressableScale>
        )}
        <PressableScale label="Zu Buchstabe springen" testID={`${id}-open`} onPress={() => setOpen(true)}
          style={{ minWidth: 64, height: 56, paddingHorizontal: 16, borderRadius: 28, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center', ...float }}>
          <Text style={{ color: c.paper, fontFamily: font[700], fontSize: 18 }}>{current ?? 'A–Z'}</Text>
        </PressableScale>
      </View>
      {open && (
        <Sheet title="Buchstabe wählen" subtitle="Anfangsbuchstabe im Pinyin" onClose={() => setOpen(false)}>
          {current && <Button title="Alle Buchstaben" kind="secondary" onPress={() => { setOpen(false); onPick(null); }} />}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {letters.map((l) => {
              const on = l.letter === current;
              return (
                <PressableScale key={l.letter} role="button" label={`${l.letter}, ${l.count} Wörter`} onPress={() => { setOpen(false); onPick(l.letter); }}
                  style={{ flexBasis: '17%', flexGrow: 1, height: 72, borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: 0,
                    backgroundColor: on ? c.redBg : c.card, borderWidth: 2, borderColor: on ? c.red : 'transparent' }}>
                  <Text style={{ fontFamily: font[700], fontSize: 26, color: on ? c.red : c.ink }}>{l.letter}</Text>
                  <T size={13} color={c.soft}>{l.count}</T>
                </PressableScale>
              );
            })}
            {/* Leere Plätze, damit die letzte Reihe nicht breiter wird (fünf je Reihe). */}
            {Array.from({ length: (5 - (letters.length % 5)) % 5 }, (_, k) => <View key={`leer${k}`} style={{ flexBasis: '17%', flexGrow: 1 }} />)}
          </View>
        </Sheet>
      )}
    </>
  );
}

/**
 * Buchstabe wählen in einer SectionList: zeigt nur noch diesen Abschnitt (kurze Liste statt endlosem
 * Scrollen), am Ende „Weiter mit …“. Echtes Hinspringen in einer langen, virtualisierten Liste mit
 * unterschiedlich hohen Zeilen trifft nicht verlässlich (die Liste misst Zeilen erst nach und nach).
 * `scope` ändert sich mit Stufe, Thema oder Filter, dann gilt wieder „alle Buchstaben“.
 */
export function useLetterJump<T, S extends { letter: string; data: readonly T[]; count?: number }>(
  ref: RefObject<SectionList<T, S> | null>, sections: readonly S[], scope: string,
) {
  const [letter, setLetter] = useState<string | null>(null);
  const [seenScope, setSeenScope] = useState(scope);
  if (seenScope !== scope) { setSeenScope(scope); setLetter(null); }
  const [showTop, setShowTop] = useState(false);
  const letters = useMemo(() => sections.map((s) => ({ letter: s.letter, count: s.count ?? s.data.length })), [sections]);
  const at = letter ? sections.findIndex((s) => s.letter === letter) : -1;
  const shown = useMemo(() => (at >= 0 ? [sections[at]] : sections), [at, sections]);
  const next = at >= 0 ? sections[at + 1]?.letter : undefined;

  const toSection = useCallback(() => {
    // Nach dem Neuzeichnen zum Buchstaben-Kopf (er ist dann der erste Abschnitt und sicher gemessen).
    setTimeout(() => ref.current?.scrollToLocation({ sectionIndex: 0, itemIndex: 0, viewOffset: 0, animated: false }), 50);
  }, [ref]);
  const pick = useCallback((l: string | null) => { setLetter(l); if (l) toSection(); }, [toSection]);
  const onTop = useCallback(() => { ref.current?.getScrollResponder()?.scrollTo({ y: 0, animated: true }); }, [ref]);
  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, layoutMeasurement } = e.nativeEvent;
    setShowTop(contentOffset.y > layoutMeasurement.height);
  }, []);
  return {
    letters, letter: at >= 0 ? letter : null, shown, next, pick, showTop, onTop,
    list: { onScroll, scrollEventThrottle: 100, onScrollToIndexFailed: () => undefined },
  };
}

/** Kopf über der Liste, wenn ein Buchstabe gewählt ist: „Buchstabe S“ mit Zurück zu allen. */
export function LetterBar({ letter, count, onClear }: { letter: string; count: number; onClear: () => void }) {
  const { c } = useTheme();
  return (
    <PressableScale label={`Buchstabe ${letter}, ${count} Wörter. Alle Buchstaben zeigen`} testID="letter-clear" onPress={onClear}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 14, borderRadius: 16, backgroundColor: c.ink, alignSelf: 'flex-start' }}>
      <Text style={{ color: c.paper, fontFamily: font[700], fontSize: 16 }}>Buchstabe {letter}</Text>
      <Icon name="close" size={20} color={c.paper} />
    </PressableScale>
  );
}

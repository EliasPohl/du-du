import { useDeferredValue, useMemo } from 'react';
import { recentDays } from '@/lib/progress';
import { useApp } from '@/lib/store';
import { HistoryDays } from '@/ui/history';
import { Card, EmptyState, Screen, T } from '@/ui/kit';
import { useTheme } from '@/ui/theme';

/** So viele Tage stehen sofort da, auch auf einem Tablet ist das mehr als ein Bildschirm. */
const FIRST_DAYS = 8;

/**
 * Ganzer Verlauf als eigener Bildschirm (wie „Alle ansehen“ in großen Apps). Unter „Ich“ steht nur die kurze Fassung,
 * so springt dort nichts auf und zu (Feedback Elias 18.12.).
 */
export default function Verlauf() {
  const { c } = useTheme();
  const cards = useApp((s) => s.cards);
  const days = useMemo(() => recentDays(cards, 30), [cards]);
  // Nach einem Jahr sind das gut 700 Wörter. Erst die Tage, die auf den Bildschirm passen, die anderen folgen von selbst.
  const shown = useDeferredValue(days.length, FIRST_DAYS);
  return (
    <Screen edges={['left', 'right']}>
      {days.length === 0 ? (
        <EmptyState icon="history" title="Noch kein Verlauf" text="Hier stehen deine geübten Wörter, Tag für Tag." />
      ) : (
        <>
          <T color={c.soft}>Die Wörter der letzten 30 Übungstage. Jedes Wort steht an dem Tag, an dem du es zuletzt geübt hast.</T>
          <Card style={{ gap: 16 }}>
            <HistoryDays days={days.slice(0, shown)} />
          </Card>
        </>
      )}
    </Screen>
  );
}

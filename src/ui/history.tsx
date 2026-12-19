import { useState } from 'react';
import { Text, View } from 'react-native';
import { lookupWord } from '@/lib/data';
import { dayLabel, type Day } from '@/lib/progress';
import type { TextToken } from '@/lib/types';
import { PressableScale, Row, T } from './kit';
import { useTheme, zh } from './theme';
import { WordSheet } from './word-sheet';

/**
 * Geübte Wörter Tag für Tag als Kacheln (grün = sicher, gold = am Lernen). Antippen öffnet das Wort-Fenster.
 * perDay begrenzt die Kacheln je Tag (kurze Fassung unter „Ich“), ohne Angabe stehen alle da (Bildschirm „Verlauf“).
 */
export function HistoryDays({ days, perDay }: { days: Day[]; perDay?: number }) {
  const { c, hz } = useTheme();
  const [sheet, setSheet] = useState<TextToken | null>(null);
  return (
    <>
      {days.map((d) => {
        const shown = perDay ? d.words.slice(0, perDay) : d.words;
        return (
          <View key={d.day} style={{ gap: 8 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T variant="label">{dayLabel(d.day)}</T>
              <T variant="small" color={c.soft}>{d.words.length} {d.words.length === 1 ? 'Wort' : 'Wörter'}</T>
            </Row>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {shown.map((w) => {
                const info = lookupWord(w.hanzi);
                return (
                  <PressableScale key={w.hanzi} label={`${w.hanzi}${info ? `, ${info.pinyin}` : ''}, ${w.status === 'known' ? 'sicher' : 'am Lernen'}`}
                    onPress={() => setSheet({ w: w.hanzi, p: info?.pinyin ?? '', l: info?.level })}
                    style={{ minHeight: 48, minWidth: 48, paddingHorizontal: 10, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
                      backgroundColor: w.status === 'known' ? c.jadeBg : c.goldBg }}>
                    <Text style={{ fontFamily: zh[500], fontSize: hz(22), lineHeight: hz(30), color: c.ink }}>{w.hanzi}</Text>
                  </PressableScale>
                );
              })}
              {d.words.length > shown.length && (
                <T variant="small" color={c.soft} style={{ alignSelf: 'center', marginLeft: 4 }}>und {d.words.length - shown.length} weitere</T>
              )}
            </View>
          </View>
        );
      })}
      <WordSheet token={sheet} onClose={() => setSheet(null)} />
    </>
  );
}

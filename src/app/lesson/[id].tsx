import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { textById, themeById } from '@/lib/data';
import { speak, stopSpeaking } from '@/lib/speech';
import { actions, useApp, type PinyinMode } from '@/lib/store';
import { wordStatus } from '@/lib/srs';
import { isWord, type Sentence, type TextToken } from '@/lib/types';
import { Button, Chip, Row, T, tap } from '@/ui/kit';
import { useTheme } from '@/ui/theme';
import { WordSheet } from '@/ui/word-sheet';

const sentenceText = (s: Sentence) => s.words.map((w) => w.w).join('');
const PINYIN_LABEL: Record<PinyinMode, string> = { all: 'Pinyin: alle', new: 'Pinyin: neue', off: 'Pinyin: aus' };
const NEXT_MODE: Record<PinyinMode, PinyinMode> = { all: 'new', new: 'off', off: 'all' };

export default function Lesson() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const text = textById(id);
  const { c, hz } = useTheme();
  const settings = useApp((s) => s.settings);
  const cards = useApp((s) => s.cards);
  const [current, setCurrent] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(true);
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [sheet, setSheet] = useState<TextToken | null>(null);
  const started = useRef(0);
  const playRef = useRef(false);

  useEffect(() => {
    started.current = Date.now();
    return () => {
    stopSpeaking();
    const min = Math.max(1, Math.round((Date.now() - started.current) / 60000));
    actions.addMinutes(min);
    };
  }, []);

  if (!text) return <T>Text nicht gefunden.</T>;

  const playFrom = (i: number) => {
    if (i >= text.sentences.length) { setPlaying(false); playRef.current = false; setCurrent(null); return; }
    setCurrent(i);
    speak(sentenceText(text.sentences[i]), {
      rate: slow ? settings.slowRate : 0.95,
      onDone: () => { if (playRef.current) setTimeout(() => playFrom(i + 1), 450); },
    });
  };
  const togglePlay = () => {
    if (playing) { playRef.current = false; setPlaying(false); stopSpeaking(); return; }
    playRef.current = true; setPlaying(true); playFrom(current ?? 0);
  };

  const showPinyin = (t: TextToken) => {
    if (settings.pinyin === 'all') return true;
    if (settings.pinyin === 'off') return false;
    return wordStatus(cards[t.w]) !== 'known' && (t.l == null || t.l >= text.level);
  };
  const isNew = (t: TextToken) => !t.name && !cards[t.w] && (t.l == null || t.l > text.level || !!t.g);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }} edges={['bottom', 'left', 'right']}>
      <Stack.Screen options={{ title: text.title.de }} />
      <Row gap={8} style={{ paddingHorizontal: 16, paddingVertical: 8, flexWrap: 'wrap' }}>
        <Chip label={PINYIN_LABEL[settings.pinyin]} onPress={() => actions.updateSettings({ pinyin: NEXT_MODE[settings.pinyin] })} />
        <Chip label={slow ? 'Langsam' : 'Normal'} active={slow} onPress={() => setSlow(!slow)} />
        <Chip label={themeById(text.theme)?.label ?? ''} />
      </Row>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 140, gap: 6 }}>
        <T size={hz(26)} weight="700" style={{ marginBottom: 8 }}>{text.title.zh.replace(/ /g, '')}</T>
        {text.sentences.map((s, i) => (
          <Pressable key={i} onLongPress={() => { tap(); setCurrent(i); playRef.current = false; setPlaying(false); speak(sentenceText(s), { rate: slow ? settings.slowRate : 0.95 }); }}
            style={{ padding: 12, borderRadius: 20, backgroundColor: current === i ? c.goldBg : 'transparent' }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end' }}>
              {s.words.map((t, j) => isWord(t) ? (
                <Pressable key={j} onPress={() => { tap(); setSheet(t); if (!t.name) actions.learnWord(t.w, text.id); speak(t.w, { rate: 0.7 }); }}
                  style={({ pressed }) => ({ alignItems: 'center', paddingHorizontal: 2, borderRadius: 10, backgroundColor: pressed ? c.redBg : 'transparent' })}>
                  <Text style={{ fontSize: 14, color: c.soft, minHeight: 18 }}>{showPinyin(t) ? t.p.replace(/ /g, '') : ' '}</Text>
                  <Text style={{ fontSize: hz(30), color: c.ink, lineHeight: hz(40),
                    textDecorationLine: isNew(t) ? 'underline' : 'none', textDecorationStyle: 'dotted', textDecorationColor: c.red }}>{t.w}</Text>
                </Pressable>
              ) : (
                <Text key={j} style={{ fontSize: hz(30), color: c.ink, lineHeight: hz(40) }}>{t.w}</Text>
              ))}
            </View>
            <Pressable onPress={() => { tap(); const n = new Set(open); if (n.has(i)) n.delete(i); else n.add(i); setOpen(n); }} hitSlop={8}>
              <T size={15} color={c.soft} style={{ marginTop: 4 }}>
                {settings.showTranslation || open.has(i) ? s.de : 'Übersetzung ▸'}
              </T>
            </Pressable>
          </Pressable>
        ))}
        <T size={14} color={c.soft} center style={{ marginTop: 8 }}>Tipp: Satz lange drücken, um nur ihn zu hören.</T>
      </ScrollView>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingBottom: 24, flexDirection: 'row', gap: 10,
        backgroundColor: c.paper, borderTopWidth: 1, borderTopColor: c.line }}>
        <Button title={playing ? '❚❚ Pause' : '▶ Vorlesen'} kind="secondary" style={{ flex: 1 }} onPress={togglePlay} />
        <Button title="Nachsprechen" style={{ flex: 1 }} onPress={() => { stopSpeaking(); playRef.current = false; router.push(`/speak/${text.id}`); }} />
      </View>
      <WordSheet token={sheet} onClose={() => setSheet(null)} />
    </SafeAreaView>
  );
}

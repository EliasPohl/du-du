import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { textById, themeById } from '@/lib/data';
import { speak, stopSpeaking } from '@/lib/speech';
import { actions, useApp, type PinyinMode } from '@/lib/store';
import { wordStatus } from '@/lib/srs';
import { isWord, type Sentence, type TextToken } from '@/lib/types';
import { Button, Chip, Hz, Icon, IconButton, Row, T, tap } from '@/ui/kit';
import { font, radius, useTheme, zh } from '@/ui/theme';
import { themeIcon } from '@/ui/theme-icons';
import { WordSheet } from '@/ui/word-sheet';

const sentenceText = (s: Sentence) => s.words.map((w) => w.w).join('');
const PINYIN_LABEL: Record<PinyinMode, string> = { all: 'Pinyin: alle', new: 'Pinyin: neue', off: 'Pinyin: aus' };
const PINYIN_ICON = { all: 'alphabetical-variant', new: 'alphabetical', off: 'alphabetical-off' } as const;
const NEXT_MODE: Record<PinyinMode, PinyinMode> = { all: 'new', new: 'off', off: 'all' };

/** Satzzeichen hängen am Wort davor, damit sie nie allein eine Zeile beginnen. */
function groupTokens<W extends { p?: string }>(words: W[]): W[][] {
  const groups: W[][] = [];
  for (const t of words) {
    const punct = typeof t.p !== 'string';
    if (punct && groups.length) groups[groups.length - 1].push(t);
    else groups.push([t]);
  }
  return groups;
}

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
        <Chip icon={PINYIN_ICON[settings.pinyin]} label={PINYIN_LABEL[settings.pinyin]} onPress={() => actions.updateSettings({ pinyin: NEXT_MODE[settings.pinyin] })} />
        <Chip icon={slow ? 'tortoise' : 'run'} label={slow ? 'Langsam' : 'Normal'} active={slow} onPress={() => setSlow(!slow)} />
        <Chip icon="translate" label="Deutsch" active={settings.showTranslation} onPress={() => actions.updateSettings({ showTranslation: !settings.showTranslation })} />
      </Row>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 150, gap: 4 }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12, paddingHorizontal: 4 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Hz size={hz(34)} bold>{text.title.zh.replace(/ /g, '')}</Hz>
            <Row gap={6}>
              <Icon name={themeIcon(text.theme)} size={18} color={c.soft} />
              <T variant="small" color={c.soft}>{themeById(text.theme)?.label}</T>
            </Row>
          </View>
          <View style={{ paddingHorizontal: 12, minHeight: 36, borderRadius: 18, borderWidth: 1, borderColor: c.line, justifyContent: 'center' }}>
            <T variant="label" color={c.soft}>HSK {text.level}</T>
          </View>
        </Row>
        <View style={{ backgroundColor: c.card, borderRadius: radius.l, borderWidth: 1, borderColor: c.line, overflow: 'hidden' }}>
        {text.sentences.map((s, i) => {
          const active = current === i;
          const playOne = () => { setCurrent(i); playRef.current = false; setPlaying(false); speak(sentenceText(s), { rate: slow ? settings.slowRate : 0.95 }); };
          return (
            <View key={i} accessibilityLabel={`Satz ${i + 1}`}
              style={{ paddingVertical: 12, paddingLeft: 14, paddingRight: 6, backgroundColor: active ? c.goldBg : 'transparent',
                borderLeftWidth: 4, borderLeftColor: active ? c.red : 'transparent', borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
              <Row gap={8} style={{ alignItems: 'flex-start' }}>
                <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                  {groupTokens(s.words).map((g, j) => (
                    <View key={j} style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
                      {g.map((t, k) => isWord(t) ? (
                        <Pressable key={k} accessibilityRole="button" accessibilityLabel={`${t.w}, ${t.p}`} testID="inline-word"
                          onPress={() => { tap(); setSheet(t); if (!t.name) actions.learnWord(t.w, text.id); speak(t.w, { rate: 0.7 }); }}
                          style={({ pressed }) => ({ alignItems: 'center', paddingHorizontal: 2, minHeight: 48, justifyContent: 'flex-end', borderRadius: 10, backgroundColor: pressed ? c.redBg : 'transparent' })}>
                          <Text style={{ fontSize: 15, color: c.soft, minHeight: 20, fontFamily: font[400] }}>{showPinyin(t) ? t.p.replace(/ /g, '') : ' '}</Text>
                          <Text style={{ fontSize: hz(30), color: c.ink, lineHeight: hz(42), fontFamily: zh[500],
                            textDecorationLine: isNew(t) ? 'underline' : 'none', textDecorationStyle: 'dotted', textDecorationColor: c.red }}>{t.w}</Text>
                        </Pressable>
                      ) : (
                        <Text key={k} style={{ fontSize: hz(30), color: c.ink, lineHeight: hz(42), fontFamily: zh[500] }}>{t.w}</Text>
                      ))}
                    </View>
                  ))}
                </View>
                <IconButton icon={active ? 'volume-high' : 'volume-medium'} label={`Satz ${i + 1} anhören`} color={active ? c.gold : c.soft} onPress={playOne} />
              </Row>
              {settings.showTranslation || open.has(i) ? (
                <T variant="small" color={c.soft} style={{ marginTop: 6 }}>{s.de}</T>
              ) : (
                <Pressable accessibilityRole="button" accessibilityLabel="Übersetzung zeigen" onPress={() => { tap(); setOpen(new Set(open).add(i)); }}
                  style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}>
                  <Row gap={4}><Icon name="translate" size={18} color={c.soft} /><T variant="small" color={c.soft}>Übersetzung zeigen</T></Row>
                </Pressable>
              )}
            </View>
          );
        })}
        </View>
      </ScrollView>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 12, paddingTop: 12, paddingBottom: 24, flexDirection: 'row', gap: 8,
        backgroundColor: c.paper, borderTopWidth: 1, borderTopColor: c.line }}>
        <Button title={playing ? 'Pause' : 'Vorlesen'} icon={playing ? 'pause' : 'play'} kind="secondary" onPress={togglePlay} />
        <Button title="Nachsprechen" icon="microphone" style={{ flex: 1 }} onPress={() => { stopSpeaking(); playRef.current = false; router.push(`/speak/${text.id}`); }} />
      </View>
      <WordSheet token={sheet} onClose={() => setSheet(null)} />
    </SafeAreaView>
  );
}

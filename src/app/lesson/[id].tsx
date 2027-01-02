import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useDeferredValue, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View, type ScrollViewInstance } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { textById, themeById } from '@/lib/data';
import { joinPinyin } from '@/lib/pinyin';
import { speakSentence, speakWord, stopSpeaking } from '@/lib/speech';
import { actions, useApp, type PinyinMode, type Settings } from '@/lib/store';
import { wordStatus, type WordCard } from '@/lib/srs';
import { groupTokens } from '@/lib/textbank';
import { isWord, type ReadingText, type Sentence, type TextToken } from '@/lib/types';
import { BottomBar, Button, EmptyState, Hz, Icon, IconButton, Row, spoken as spokenText, T, ToggleBar } from '@/ui/kit';
import { aboveBar, hasMouse, MAX_SCALE, useLayout, useShortcuts } from '@/ui/layout';
import { font, radius, useTheme, zh } from '@/ui/theme';
import { themeIcon } from '@/ui/theme-icons';
import { useKeepAwakeWhile } from '@/ui/keep-awake';
import { useSoundCut } from '@/ui/sound-cut';
import { useStudyTime } from '@/ui/study-time';
import { counts } from '@/ui/tap';
import { WordDetails, WordSheet } from '@/ui/word-sheet';

const sentenceText = (s: Sentence) => s.words.map((w) => w.w).join('');
const PINYIN_LABEL: Record<PinyinMode, string> = { all: 'Pinyin', new: 'Pinyin: neu', off: 'Ohne Pinyin' };
const NEXT_MODE: Record<PinyinMode, PinyinMode> = { all: 'new', new: 'off', off: 'all' };

interface Face { word: string; pinyin: string; spoken: boolean; isNew: boolean; size: number; line: number }

/**
 * Mitlesen: Das gesprochene Wort hebt sich wie unter einer Leselampe ab (weiche hellrote Fläche, Zeichen in Rot,
 * leicht größer), weich ein- und ausgeblendet. Der Satz dazu ist nur leicht heller abgesetzt, damit die Markierung
 * des Wortes das Auffälligste bleibt.
 */
function MovingFace({ word, pinyin, spoken, size, line }: Omit<Face, 'isNew'>) {
  const { c } = useTheme();
  const v = useSharedValue(0);
  useEffect(() => { v.set(withTiming(spoken ? 1 : 0, { duration: spoken ? 140 : 320 })); }, [spoken, v]);
  const mark = useAnimatedStyle(() => ({ opacity: v.get(), transform: [{ scale: 0.9 + v.get() * 0.1 }] }));
  const face = useAnimatedStyle(() => ({ color: interpolateColor(v.get(), [0, 1], [c.ink, c.red]), transform: [{ scale: 1 + v.get() * 0.04 }] }));
  const sound = useAnimatedStyle(() => ({ color: interpolateColor(v.get(), [0, 1], [c.soft, c.red]) }));
  return (
    <>
      <Animated.View pointerEvents="none" testID={spoken ? 'spoken-word' : undefined}
        style={[{ position: 'absolute', left: -2, right: -2, top: 0, bottom: 0, borderRadius: 12, backgroundColor: c.redBg }, mark]} />
      <Animated.Text maxFontSizeMultiplier={MAX_SCALE} style={[pinyinFace, sound]}>{pinyin}</Animated.Text>
      <Animated.Text maxFontSizeMultiplier={MAX_SCALE} style={[{ fontSize: size, lineHeight: line, fontFamily: zh[500] }, face]}>{word}</Animated.Text>
    </>
  );
}
const pinyinFace = { fontSize: 15, minHeight: 20, fontFamily: font[400] };

/**
 * Ein Wort im Text. Beweglich wird es erst, wenn es zum ersten Mal vorgelesen wird: Alle von Anfang an beweglich zu bauen,
 * kostete beim Öffnen der Geschichte die meiste Zeit. Neue Wörter tragen eine feine rote Linie darunter (eigene Linie statt
 * textDecoration: Android zeichnet „dotted“ als dicke durchgezogene Linie).
 */
function WordFace({ isNew, ...face }: Face) {
  const { c } = useTheme();
  const [moves, setMoves] = useState(false);
  if (face.spoken && !moves) setMoves(true);
  return (
    <>
      {moves ? <MovingFace {...face} /> : (
        <>
          <Text maxFontSizeMultiplier={MAX_SCALE} style={[pinyinFace, { color: c.soft }]}>{face.pinyin}</Text>
          <Text maxFontSizeMultiplier={MAX_SCALE} style={{ fontSize: face.size, lineHeight: face.line, fontFamily: zh[500], color: c.ink }}>{face.word}</Text>
        </>
      )}
      {isNew && <View testID="new-word-line" pointerEvents="none" style={{ position: 'absolute', left: 6, right: 6, bottom: 3, height: 2, borderRadius: 1, backgroundColor: c.red, opacity: 0.6 }} />}
    </>
  );
}

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const text = textById(id);
  if (!text) return <EmptyState icon="book-off-outline" title="Geschichte nicht gefunden" text="Wähle auf der Startseite eine andere." action={{ title: 'Zur Startseite', onPress: () => router.replace('/') }} />;
  return <Lesson key={text.id} text={text} />;
}

/** Laptop: Platz neben dem Text für das angeklickte Wort. So bleibt die Geschichte beim Nachschlagen sichtbar. */
function WordPanel({ token, textId, onClose }: { token: TextToken | null; textId: string; onClose: () => void }) {
  const { c } = useTheme();
  return (
    <View testID="word-panel" style={{ width: 360, marginRight: 16, marginTop: 4, marginBottom: 24, borderRadius: radius.l, backgroundColor: c.paper, overflow: 'hidden',
      shadowColor: c.shadow, shadowOpacity: 0.1, shadowRadius: 16, shadowOffset: { width: 0, height: 2 } }}>
      {token ? <WordDetails key={token.w} token={token} textId={textId} onClose={onClose} /> : (
        <View style={{ flex: 1, justifyContent: 'center', padding: 28, gap: 12 }}>
          <Hz size={56} bold color={c.red}>字</Hz>
          <T variant="heading">Klick auf ein Wort</T>
          <T color={c.soft}>Hier stehen dann Aussprache, Bedeutung und wie man es schreibt.</T>
          {hasMouse && <T variant="small" color={c.soft} style={{ marginTop: 12 }}>Leertaste: vorlesen und anhalten{'\n'}Pfeil nach rechts oder links: Satz vor und zurück</T>}
        </View>
      )}
    </View>
  );
}

const isNew = (t: TextToken, level: number, cards: Record<string, WordCard>) => !t.name && !cards[t.w] && (t.l == null || t.l > level || !!t.g);

interface SentenceRowProps {
  text: ReadingText;
  i: number;
  settings: Settings;
  cards: Record<string, WordCard>;
  /** Dieser Satz ist gerade dran. */
  active: boolean;
  /** Er wird einzeln vorgelesen, seine Taste hält dann an. */
  playing: boolean;
  /** Mitlesen: das gerade gesprochene Wort (Index in words). */
  spoken: number | null;
  /** Die Übersetzung ist aufgeklappt. */
  open: boolean;
  /** Laptop: das angeklickte Wort, wenn es in diesem Satz steht. */
  picked: TextToken | null;
  onPlay: (i: number, playing: boolean) => void;
  onToggle: (i: number) => void;
  onWord: (t: TextToken) => void;
  onPlace: (i: number, y: number) => void;
}

/**
 * Ein Satz mit seinen Wörtern und Tasten. Ein eigener Baustein, damit beim Vorlesen nur der Satz neu entsteht, in dem die
 * Markierung wandert, und nicht mit jedem Wort die ganze Geschichte.
 */
function SentenceRow({ text, i, settings, cards, active, playing, spoken, open, picked, onPlay, onToggle, onWord, onPlace }: SentenceRowProps) {
  const { c, hz } = useTheme();
  const s = text.sentences[i];
  const showPinyin = (t: TextToken) => {
    if (settings.pinyin === 'all') return true;
    if (settings.pinyin === 'off') return false;
    return wordStatus(cards[t.w]) !== 'known' && (t.l == null || t.l >= text.level);
  };
  return (
    <View role="group" accessibilityLabel={spokenText(`Satz ${i + 1}`, s.words.map((w) => w.w).join(''))} onLayout={(e) => onPlace(i, e.nativeEvent.layout.y)}
      style={{ paddingVertical: 12, paddingLeft: 14, paddingRight: 6, backgroundColor: active ? c.paper : 'transparent',
        borderLeftWidth: 4, borderLeftColor: active ? c.red : 'transparent', borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
      <Row gap={8} style={{ alignItems: 'flex-start' }}>
        {/* Als eigene Gruppe: Sonst liest TalkBack mitten im Satz „Satz 1 anhören“ vor, weil die Taste neben der ersten Zeile steht. */}
        <View importantForAccessibility="yes" style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            {groupTokens(s.words.map((t, idx) => ({ ...t, idx }))).map((g, j) => (
              <View key={j} style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
                {g.map((t, k) => isWord(t) ? (
                  <Pressable key={k} accessibilityRole="button" accessibilityLabel={`${t.w}, ${joinPinyin(t.p)}${isNew(t, text.level, cards) ? ', neues Wort' : ''}`} testID="inline-word"
                    onPress={(e) => { if (counts(e)) onWord(s.words[t.idx]); }}
                    style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({ alignItems: 'center', paddingHorizontal: 2, minHeight: 48, justifyContent: 'flex-end', borderRadius: 10,
                      backgroundColor: pressed || hovered || picked === s.words[t.idx] ? c.redBg : 'transparent' })}>
                    <WordFace word={t.w} pinyin={showPinyin(t) ? joinPinyin(t.p) : ' '} spoken={spoken === t.idx} isNew={isNew(t, text.level, cards)} size={hz(30)} line={hz(42)} />
                  </Pressable>
                ) : (
                  // Satzzeichen nennt schon der Name des Satzes. Allein läse TalkBack „Komma, Doppelpunkt, Anführungszeichen“ vor.
                  <Text key={k} aria-hidden maxFontSizeMultiplier={MAX_SCALE} style={{ fontSize: hz(30), color: c.ink, lineHeight: hz(42), fontFamily: zh[500] }}>{t.w}</Text>
                ))}
              </View>
            ))}
          </View>
          {/* Übersetzung direkt unter dem Satz, links neben den Werkzeugen. */}
          {(settings.showTranslation || open) && (
            <T variant="small" color={c.soft} style={{ marginTop: 4 }}>{s.de}</T>
          )}
        </View>
        {/* Werkzeuge je Satz rechts untereinander: anhören und (wie bei Du Chinese) Übersetzung auf- und zuklappen. */}
        <View>
          <IconButton icon={playing ? 'stop-circle-outline' : active ? 'volume-high' : 'volume-medium'}
            label={playing ? `Satz ${i + 1} stoppen` : `Satz ${i + 1} anhören`} color={playing || active ? c.red : c.soft} onPress={() => onPlay(i, playing)} />
          {!settings.showTranslation && (
            <IconButton icon="translate" label={open ? `Übersetzung von Satz ${i + 1} ausblenden` : `Übersetzung von Satz ${i + 1} zeigen`}
              color={open ? c.red : c.soft} onPress={() => onToggle(i)} />
          )}
        </View>
      </Row>
    </View>
  );
}

/** So viele Sätze füllen den Bildschirm eines Handys sicher. */
const FIRST_SENTENCES = 4;

function Lesson({ text }: { text: ReadingText }) {
  const { panel } = useLayout();
  const { c, hz } = useTheme();
  const settings = useApp((s) => s.settings);
  const cards = useApp((s) => s.cards);
  const [current, setCurrent] = useState<number | null>(null);
  /** Was gerade vorgelesen wird: die ganze Geschichte, ein einzelner Satz (Index) oder nichts. */
  const [audio, setAudio] = useState<'all' | number | null>(null);
  /** Mitlesen: gerade gesprochenes Wort (Satz, Index in s.words). */
  const [spoken, setSpoken] = useState<{ s: number; w: number } | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  const rowY = useRef<number[]>([]);
  const cardY = useRef(0);
  const [slow, setSlow] = useState(true);
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [sheet, setSheet] = useState<TextToken | null>(null);
  /** Tempo für den nächsten Satz: Das Vorlesen läuft über mehrere Sätze und soll ein Umschalten mitbekommen. */
  const slowNow = useRef(true);
  const playRef = useRef(false);
  const gap = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Beim Vorlesen bleibt der Bildschirm an, sonst geht er mitten in der Geschichte aus.
  useKeepAwakeWhile(audio !== null, 'vorlesen');

  useStudyTime();
  useEffect(() => () => {
    if (gap.current) clearTimeout(gap.current);
    stopSpeaking();
  }, []);

  // Alles anhalten: auch die kurze Pause zwischen zwei Sätzen, sonst startete danach der nächste Satz
  // ohne Stopp-Knopf (früherer Fehler).
  const stopAll = () => {
    playRef.current = false;
    if (gap.current) { clearTimeout(gap.current); gap.current = null; }
    stopSpeaking();
    setAudio(null);
    setSpoken(null);
  };
  useSoundCut(stopAll);
  const playFrom = (i: number) => {
    if (i >= text.sentences.length) { playRef.current = false; setAudio(null); setCurrent(null); return; }
    setCurrent(i);
    scroll.current?.scrollTo({ y: Math.max(0, cardY.current + (rowY.current[i] ?? 0) - 16), animated: true });
    speakSentence(text.id, i, sentenceText(text.sentences[i]), {
      slow: slowNow.current, slowRate: settings.slowRate, onWord: (w) => setSpoken(w == null ? null : { s: i, w }),
      onDone: () => {
        if (!playRef.current) return;
        gap.current = setTimeout(() => { gap.current = null; if (playRef.current) playFrom(i + 1); }, 450);
      },
    });
  };
  const togglePlay = () => {
    if (audio !== null) { stopAll(); return; }
    playRef.current = true; setAudio('all'); playFrom(current ?? 0);
  };
  // Diese vier hängen nicht davon ab, was gerade läuft. So bleiben sie dieselben, und die Sätze müssen ihretwegen nicht neu entstehen.
  const playOne = (i: number, playing: boolean) => {
    stopAll();
    if (!playing) playSentence(i);
  };
  const look = (t: TextToken) => { stopAll(); setSheet(t); speakWord(t.w, t.p); };
  const toggleOpen = (i: number) => setOpen((o) => { const next = new Set(o); if (!next.delete(i)) next.add(i); return next; });
  const place = (i: number, y: number) => { rowY.current[i] = y; };
  const playSentence = (i: number) => {
    setCurrent(i); setAudio(i);
    speakSentence(text.id, i, sentenceText(text.sentences[i]), {
      slow: slowNow.current, slowRate: settings.slowRate, onWord: (w) => setSpoken(w == null ? null : { s: i, w }),
      onDone: () => setAudio((a) => (a === i ? null : a)),
    });
  };

  // Umschalten beim Vorlesen: der laufende Satz beginnt gleich im neuen Tempo.
  const toggleSlow = () => {
    slowNow.current = !slow;
    setSlow(!slow);
    if (audio === null) return;
    if (gap.current) { clearTimeout(gap.current); gap.current = null; }
    if (audio === 'all') playFrom(current ?? 0);
    else playSentence(audio);
  };

  // Laptop: Leertaste liest vor, Pfeile springen satzweise.
  const jump = (by: number) => {
    const to = Math.min(text.sentences.length - 1, Math.max(0, current === null ? 0 : current + by));
    const all = audio === 'all';
    stopAll();
    scroll.current?.scrollTo({ y: Math.max(0, cardY.current + (rowY.current[to] ?? 0) - 16), animated: true });
    if (all) { playRef.current = true; setAudio('all'); playFrom(to); } else playSentence(to);
  };
  useShortcuts({ Space: togglePlay, ArrowRight: () => jump(1), ArrowLeft: () => jump(-1) });

  const hasNew = text.sentences.some((s) => s.words.some((t) => isWord(t) && isNew(t, text.level, cards)));
  // Die ersten Sätze stehen sofort da, der Rest folgt gleich danach.
  const shown = useDeferredValue(text.sentences.length, FIRST_SENTENCES);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }} edges={['bottom', 'left', 'right']}>
      <Stack.Screen options={{ title: text.title.de }} />
      <View style={{ flex: 1, flexDirection: 'row' }}>
      <View style={{ flex: 1, minWidth: 0 }}>
      <Row gap={8} style={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 8 }}>
        <View style={{ flex: 1 }}>
          <ToggleBar items={[
            { label: PINYIN_LABEL[settings.pinyin], on: settings.pinyin !== 'off', onPress: () => actions.updateSettings({ pinyin: NEXT_MODE[settings.pinyin] }) },
            { label: 'Deutsch', on: settings.showTranslation, onPress: () => actions.updateSettings({ showTranslation: !settings.showTranslation }) },
            { label: 'Langsam', on: slow, onPress: toggleSlow },
          ]} />
        </View>
      </Row>
      <ScrollView ref={scroll} style={aboveBar(130)} contentContainerStyle={{ padding: 16, paddingBottom: 150, gap: 4 }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12, paddingHorizontal: 4 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Hz size={hz(34)} bold>{text.title.zh.replace(/ /g, '')}</Hz>
            <Row gap={6}>
              <Icon name={themeIcon(text.theme)} size={18} color={c.soft} />
              <T variant="small" color={c.soft}>{themeById(text.theme)?.label}</T>
            </Row>
          </View>
          <T variant="label" color={c.soft} style={{ marginTop: 10 }}>HSK {text.level}</T>
        </Row>
        {hasNew && (
          <Row gap={8} style={{ paddingHorizontal: 4, marginTop: -4, marginBottom: 8 }}>
            <View style={{ width: 22, height: 2, borderRadius: 1, backgroundColor: c.red, opacity: 0.6 }} />
            <T variant="small" color={c.soft} style={{ flex: 1 }}>Rot unterstrichen = neues Wort</T>
          </Row>
        )}
        <View onLayout={(e) => { cardY.current = e.nativeEvent.layout.y; }} style={{ backgroundColor: c.card, borderRadius: radius.l, overflow: 'hidden' }}>
        {text.sentences.slice(0, shown).map((_, i) => (
          <SentenceRow key={i} text={text} i={i} settings={settings} cards={cards} active={current === i} playing={audio === i} spoken={spoken?.s === i ? spoken.w : null}
            open={open.has(i)} picked={panel && sheet && text.sentences[i].words.includes(sheet) ? sheet : null} onPlay={playOne} onToggle={toggleOpen} onWord={look} onPlace={place} />
        ))}
        </View>
      </ScrollView>
      <BottomBar style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: 24, alignItems: 'stretch' }}>
        <Button title={audio === 'all' ? 'Pause' : audio !== null ? 'Stopp' : current ? 'Weiter vorlesen' : 'Vorlesen'}
          icon={audio === 'all' ? 'pause' : audio !== null ? 'stop' : 'play'} kind="secondary" iconOnly onPress={togglePlay} />
        <Button title="Nachsprechen" icon="microphone" style={{ flex: 1 }} onPress={() => { stopAll(); router.push(`/speak/${text.id}`); }} />
      </BottomBar>
      </View>
      {panel && <WordPanel token={sheet} textId={text.id} onClose={() => setSheet(null)} />}
      </View>
      {!panel && <WordSheet token={sheet} textId={text.id} onClose={() => setSheet(null)} />}
    </SafeAreaView>
  );
}

import { router } from 'expo-router';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { lookupWord, meaningOf, themeById } from '@/lib/data';
import { speakWord } from '@/lib/speech';
import { actions, useApp } from '@/lib/store';
import { wordStatus } from '@/lib/srs';
import type { TextToken } from '@/lib/types';
import { Button, Chip, Hz, IconButton, Row, T } from './kit';
import { maxContentWidth, useTheme } from './theme';
import { StrokeOrder } from './stroke-order';
import { themeIcon } from './theme-icons';

const STATUS = { new: 'neu', learning: 'wird gelernt', known: 'bekannt' } as const;

/** Wort-Popup: Pinyin, Bedeutung, Stufe, Themen, Vorlesen, Merken. */
export function WordSheet({ token, onClose, textId }: { token: TextToken | null; onClose: () => void; textId?: string }) {
  const { c, hz } = useTheme();
  const card = useApp((s) => (token ? s.cards[token.w] : undefined));
  const starred = useApp((s) => (token ? s.starred.includes(token.w) : false));
  if (!token) return null;
  const entry = lookupWord(token.w);
  const meaning = token.g ?? (entry ? meaningOf(entry, 3) : token.name ? 'Name' : '—');
  const count = [...token.w].length;
  const long = count > 2;
  return (
    <Modal transparent animationType="slide" visible onRequestClose={onClose}>
      <Pressable accessibilityLabel="Schließen" style={{ flex: 1, backgroundColor: c.scrim }} onPress={onClose} />
      <View style={{ width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', backgroundColor: c.paper, borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '90%', flexShrink: 1 }}>
      <ScrollView testID="word-sheet" contentContainerStyle={{ padding: 24, paddingTop: 12, gap: 14, paddingBottom: 40 }}>
        <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: c.line }} />
        {/* Kurze Wörter: Pinyin daneben. Ab drei Zeichen darunter, sonst bleibt bei großer Schrift kein Platz dafür. */}
        <Row gap={16} style={{ alignItems: long ? 'flex-start' : 'center' }}>
          {!long && <Hz size={hz(52)} bold>{token.w}</Hz>}
          <View style={{ flex: 1 }}>
            {long && <Hz size={Math.min(hz(52), Math.floor(250 / count))} bold>{token.w}</Hz>}
            <T variant="title" color={c.red}>{token.p}</T>
            <T variant="small" color={c.soft}>
              {entry?.level ? `HSK ${entry.level}` : token.name ? 'Eigenname' : 'Nicht in der HSK-Liste'}, {STATUS[wordStatus(card)]}
            </T>
          </View>
          <IconButton icon="close" label="Schließen" color={c.soft} onPress={onClose} />
        </Row>
        <T>{meaning}</T>
        <StrokeOrder word={token.w} />
        {!!entry?.themes.length && (
          <Row gap={8} style={{ flexWrap: 'wrap' }}>
            {entry.themes.map((t) => <Chip key={t} icon={themeIcon(t)} label={themeById(t)?.label ?? t} />)}
          </Row>
        )}
        <Row>
          <Button title="Anhören" icon="volume-high" kind="secondary" style={{ flex: 1 }} onPress={() => speakWord(token.w)} />
          {!token.name && (
            <Button title={starred ? 'Gemerkt' : 'Merken'} icon={starred ? 'star' : 'star-outline'} kind={starred ? 'primary' : 'secondary'} style={{ flex: 1 }}
              onPress={() => actions.toggleStar(token.w, textId)} />
          )}
        </Row>
        {!token.name && (
          <Button title="Schreiben üben" icon="draw" kind="secondary"
            onPress={() => { onClose(); router.push({ pathname: '/write', params: { w: token.w } }); }} />
        )}
      </ScrollView>
      </View>
    </Modal>
  );
}

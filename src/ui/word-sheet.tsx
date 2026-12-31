import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { glossOf, lookupWord, meaningOf, themeById } from '@/lib/data';
import { speakWord } from '@/lib/speech';
import { actions, useApp } from '@/lib/store';
import { wordStatus } from '@/lib/srs';
import type { TextToken } from '@/lib/types';
import { Button, Chip, Hz, IconButton, Row, T } from './kit';
import { useLargeText, useRoomBelow } from './layout';
import { Grip, SheetFrame } from './sheet';
import { useTheme } from './theme';
import { StrokeOrder } from './stroke-order';
import { themeIcon } from './theme-icons';

const STATUS = { new: 'neu', learning: 'wird gelernt', known: 'bekannt' } as const;

/** Wort-Fenster: am Handy ein Blatt von unten, am Laptop ein Dialog. */
export function WordSheet({ token, onClose, textId }: { token: TextToken | null; onClose: () => void; textId?: string }) {
  if (!token) return null;
  return <SheetFrame onClose={onClose} width={520}><WordDetails token={token} onClose={onClose} textId={textId} /></SheetFrame>;
}

/** Inhalt zu einem Wort: Pinyin, Bedeutung, Stufe, Themen, Strichfolge, Vorlesen, Merken. In der Lektion am Laptop direkt neben dem Text. */
export function WordDetails({ token, onClose, textId }: { token: TextToken; onClose: () => void; textId?: string }) {
  const { c, hz } = useTheme();
  const card = useApp((s) => s.cards[token.w]);
  const starred = useApp((s) => s.starred.includes(token.w));
  const entry = lookupWord(token.w);
  const meaning = glossOf(token) ?? (entry ? meaningOf(entry, 3) : token.name ? 'Name' : '—');
  const count = [...token.w].length;
  const large = useLargeText();
  const below = count > 2 || large;
  return (
      <ScrollView testID="word-sheet" contentContainerStyle={{ padding: 24, paddingTop: 12, gap: 14, paddingBottom: useRoomBelow(40) }}>
        <Grip />
        {/* Kurze Wörter: Pinyin daneben. Ab drei Zeichen oder bei großer Systemschrift darunter, sonst bleibt dafür kein Platz. */}
        <Row gap={16} style={{ alignItems: below ? 'flex-start' : 'center' }}>
          {!below && <Hz size={hz(52)} bold>{token.w}</Hz>}
          <View style={{ flex: 1 }}>
            {below && <Hz size={Math.min(hz(52), Math.floor(250 / count))} bold>{token.w}</Hz>}
            <T heading={false} variant="title" color={c.red}>{token.p}</T>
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
          <Button title="Anhören" icon="volume-high" kind="secondary" style={{ flex: 1 }} onPress={() => speakWord(token.w, token.p)} />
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
  );
}

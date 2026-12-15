import { Modal, Pressable, View } from 'react-native';
import { lookupWord, meaningOf, themeById } from '@/lib/data';
import { speak } from '@/lib/speech';
import { actions, useApp } from '@/lib/store';
import { wordStatus } from '@/lib/srs';
import type { TextToken } from '@/lib/types';
import { Button, Chip, IconButton, Row, T } from './kit';
import { useTheme } from './theme';
import { themeIcon } from './theme-icons';

const STATUS = { new: 'Neu', learning: 'Wird gelernt', known: 'Bekannt' } as const;

/** Wort-Popup: Pinyin, Bedeutung, Stufe, Themen, Vorlesen, Merken. */
export function WordSheet({ token, onClose }: { token: TextToken | null; onClose: () => void }) {
  const { c, hz } = useTheme();
  const card = useApp((s) => (token ? s.cards[token.w] : undefined));
  const starred = useApp((s) => (token ? s.starred.includes(token.w) : false));
  if (!token) return null;
  const entry = lookupWord(token.w);
  const meaning = token.g ?? (entry ? meaningOf(entry, 3) : token.name ? 'Name' : '—');
  return (
    <Modal transparent animationType="slide" visible onRequestClose={onClose}>
      <Pressable accessibilityLabel="Schließen" style={{ flex: 1, backgroundColor: c.scrim }} onPress={onClose} />
      <View style={{ backgroundColor: c.paper, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingTop: 12, gap: 14, paddingBottom: 40 }}>
        <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: c.line }} />
        <Row gap={16}>
          <T size={hz(52)} style={{ lineHeight: hz(64), fontFamily: undefined, fontWeight: '700' }}>{token.w}</T>
          <View style={{ flex: 1 }}>
            <T variant="title" color={c.red}>{token.p}</T>
            <T variant="small" color={c.soft}>
              {entry ? `HSK ${entry.level}` : token.name ? 'Eigenname' : 'außerhalb der HSK-Liste'} · {STATUS[wordStatus(card)]}
            </T>
          </View>
          <IconButton icon="close" label="Schließen" color={c.soft} onPress={onClose} />
        </Row>
        <T>{meaning}</T>
        {entry && (
          <Row gap={8} style={{ flexWrap: 'wrap' }}>
            {entry.themes.map((t) => <Chip key={t} icon={themeIcon(t)} label={themeById(t)?.label ?? t} />)}
          </Row>
        )}
        <Row>
          <Button title="Anhören" icon="volume-high" kind="secondary" style={{ flex: 1 }} onPress={() => speak(token.w, { rate: 0.7 })} />
          {!token.name && (
            <Button title={starred ? 'Gemerkt' : 'Merken'} icon={starred ? 'star' : 'star-outline'} kind={starred ? 'primary' : 'secondary'} style={{ flex: 1 }}
              onPress={() => actions.toggleStar(token.w)} />
          )}
        </Row>
      </View>
    </Modal>
  );
}

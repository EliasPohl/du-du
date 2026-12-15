import { Modal, Pressable, View } from 'react-native';
import { lookupWord, shortMeaning, themeById } from '@/lib/data';
import { speak } from '@/lib/speech';
import { actions, useApp } from '@/lib/store';
import { wordStatus } from '@/lib/srs';
import type { TextToken } from '@/lib/types';
import { Button, Chip, Row, T } from './kit';
import { useTheme } from './theme';

const STATUS = { new: 'Neu', learning: 'Wird gelernt', known: 'Bekannt' } as const;

/** Wort-Popup: Pinyin, Bedeutung, Stufe, Themen, Vorlesen, Merken. */
export function WordSheet({ token, onClose }: { token: TextToken | null; onClose: () => void }) {
  const { c, hz } = useTheme();
  const card = useApp((s) => (token ? s.cards[token.w] : undefined));
  const starred = useApp((s) => (token ? s.starred.includes(token.w) : false));
  if (!token) return null;
  const entry = lookupWord(token.w);
  const meaning = token.g ?? (entry ? shortMeaning(entry.meaning, 3) : token.name ? 'Name' : '—');
  return (
    <Modal transparent animationType="slide" visible onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' }} onPress={onClose} />
      <View style={{ backgroundColor: c.paper, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, gap: 14, paddingBottom: 40 }}>
        <Row gap={16}>
          <T size={hz(52)} weight="700">{token.w}</T>
          <View style={{ flex: 1 }}>
            <T size={22} weight="600" color={c.red}>{token.p}</T>
            <T size={15} color={c.soft}>
              {entry ? `HSK ${entry.level}` : token.name ? 'Eigenname' : 'außerhalb der HSK-Liste'} · {STATUS[wordStatus(card)]}
            </T>
          </View>
        </Row>
        <T size={18}>{meaning}</T>
        {entry && (
          <Row gap={8} style={{ flexWrap: 'wrap' }}>
            {entry.themes.map((t) => <Chip key={t} label={themeById(t)?.label ?? t} />)}
          </Row>
        )}
        <Row>
          <Button title="Anhören" kind="secondary" style={{ flex: 1 }} onPress={() => speak(token.w, { rate: 0.7 })} />
          {!token.name && (
            <Button title={starred ? 'Gemerkt ★' : 'Merken ☆'} kind="secondary" style={{ flex: 1 }}
              onPress={() => actions.toggleStar(token.w)} />
          )}
        </Row>
      </View>
    </Modal>
  );
}

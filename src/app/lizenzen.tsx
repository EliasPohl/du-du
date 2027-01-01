import { useState } from 'react';
import { Linking, View } from 'react-native';
import { LICENSE_TEXTS, paragraphs, SOURCES } from '@/lib/licenses';
import { Icon, ListItem, Screen, Section, T } from '@/ui/kit';
import { useTheme } from '@/ui/theme';

/** Woher Wörter, Zeichen, Stimmen, Schriften und Programmteile kommen. Die Lizenzen verlangen diese Nennung. */
export default function Lizenzen() {
  const { c } = useTheme();
  const [open, setOpen] = useState<string | null>(null);
  return (
    <Screen edges={['left', 'right']}>
      <T color={c.soft}>Dúdu nutzt freie Inhalte anderer. Danke an alle, die sie erstellt haben. Antippen öffnet die Quelle.</T>
      <Section title="Quellen">
        {SOURCES.map((s) => (
          <ListItem key={s.title} icon="open-in-new" title={s.title} subtitle={`${s.use}. ${s.license}`}
            onPress={() => { void Linking.openURL(s.url); }} />
        ))}
      </Section>
      <Section title="Lizenztexte">
        {LICENSE_TEXTS.map((l) => (
          <View key={l.title}>
            <ListItem title={l.title} subtitle={l.use} right={<Icon name={open === l.title ? 'chevron-up' : 'chevron-down'} color={c.soft} />}
              onPress={() => setOpen(open === l.title ? null : l.title)} />
            {open === l.title && (
              <View style={{ paddingBottom: 12 }}>
                {paragraphs(l.text).map((p, i) => <T key={i} variant="small" color={c.soft} style={{ marginTop: p.gap ? 20 : 0 }}>{p.text}</T>)}
              </View>
            )}
          </View>
        ))}
      </Section>
    </Screen>
  );
}

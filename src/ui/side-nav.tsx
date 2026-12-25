// Menü links in der Laptop-Ansicht der Web-Version (ADR 0009). Bleibt auch auf Unterseiten stehen, wie in Desktop-Apps üblich.
import { router, usePathname, type Href } from 'expo-router';
import { Text, View } from 'react-native';
import { sectionOf } from '@/lib/layout';
import { Icon, PressableScale, Seal, T } from './kit';
import { font, touch, useTheme, zh } from './theme';

export const TABS = [
  { path: '/', char: '读', title: 'Lesen' },
  { path: '/words', char: '字', title: 'Wörter' },
  { path: '/schreiben', char: '写', title: 'Schreiben' },
  { path: '/me', char: '我', title: 'Ich' },
] as const;

export const sideNavWidth = 208;

function open(to: Href, from: string) {
  if (TABS.some((t) => t.path === from)) { router.navigate(to); return; }
  // Unterseiten schließen, damit „Zurück“ danach nicht wieder in die alte Übung führt.
  if (router.canDismiss()) { router.dismissAll(); router.navigate(to); } else router.replace(to);
}

export function SideNav() {
  const { c } = useTheme();
  const path = usePathname();
  const section = sectionOf(path);
  return (
    <View testID="side-nav" style={{ width: sideNavWidth, backgroundColor: c.card, paddingHorizontal: 12, paddingVertical: 20, gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingBottom: 20 }}>
        <Seal size={40} />
        <T variant="title">Dúdu</T>
      </View>
      <View accessibilityRole="tablist" style={{ gap: 4 }}>
        {TABS.map((t) => {
          const on = section === t.path;
          return (
            <PressableScale key={t.path} role="tab" label={t.title} selected={on} onPress={() => open(t.path, path)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: touch.main, paddingHorizontal: 16, borderRadius: touch.main / 2,
                backgroundColor: on ? c.redBg : 'transparent' }}>
              <Text style={{ fontSize: 24, lineHeight: 32, color: on ? c.red : c.soft, fontFamily: zh[700] }}>{t.char}</Text>
              <Text style={{ fontSize: 17, color: on ? c.red : c.ink, fontFamily: font[on ? 700 : 600] }}>{t.title}</Text>
            </PressableScale>
          );
        })}
      </View>
      <View style={{ flex: 1 }} />
      <PressableScale label="Feedback geben" testID="feedback-tab"
        onPress={() => { if (path !== '/feedback') router.push({ pathname: '/feedback', params: { from: path } }); }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: touch.min, paddingHorizontal: 16, borderRadius: touch.min / 2 }}>
        <Icon name="message-processing-outline" size={22} color={c.soft} />
        <T variant="small" color={c.soft}>Feedback</T>
      </PressableScale>
    </View>
  );
}

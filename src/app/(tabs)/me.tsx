import { router } from 'expo-router';
import * as Updates from 'expo-updates';
import { VOICES } from '@/lib/audio-index';
import { speakSentence } from '@/lib/speech';
import { useMemo, useState } from 'react';
import { Platform, View } from 'react-native';
import { LEVELS, levelsWithTexts, WORDS } from '@/lib/data';
import { recentDays, tally } from '@/lib/progress';
import { REMINDER_HOURS, reminderLabel } from '@/lib/reminder';
import { currentStreak, dayKey } from '@/lib/days';
import { wordStatus } from '@/lib/srs';
import { actions, useApp, type Appearance, type PinyinMode } from '@/lib/store';
import { HistoryDays } from '@/ui/history';
import { Card, Columns, Icon, ListItem, Row, Screen, Section, Segmented, SwitchItem, T, type IconName } from '@/ui/kit';
import { TallyBar, TallyLegend, tallyText } from '@/ui/progress';
import { askReminderPermission, confirmReminder, openNotificationSettings, reminderSupported, useReminderBlocked } from '@/ui/reminder';
import { useLargeText } from '@/ui/layout';
import { useTheme } from '@/ui/theme';
import { useNow } from '@/ui/use-now';

const WEB = Platform.OS === 'web';
const PINYIN: { value: PinyinMode; label: string }[] = [{ value: 'all', label: 'Immer' }, { value: 'new', label: 'Neue' }, { value: 'off', label: 'Aus' }];
const SIZES = [{ value: 1, label: 'Normal' }, { value: 1.2, label: 'Groß' }, { value: 1.4, label: 'Sehr groß' }];
const SPEEDS = [{ value: 0.5, label: 'Sehr' }, { value: 0.7, label: 'Mittel' }, { value: 0.85, label: 'Etwas' }];
const LOOKS: { value: Appearance; label: string }[] = [{ value: 'system', label: 'Automatisch' }, { value: 'light', label: 'Hell' }, { value: 'dark', label: 'Dunkel' }];
const GOALS = [5, 10, 15, 20].map((g) => ({ value: g, label: `${g} Min.` }));
const HOURS = REMINDER_HOURS.map((h) => ({ value: h as number, label: `${h} Uhr` }));

/**
 * Kennzahl unter „Ich“. Bei 0 steht statt der Zahl ein kurzer Satz, der Lust macht (gestaltung.md, Grundsatz 5:
 * kein „0 Tage“, Zahlen nur, wenn sie freuen). Bei großer Systemschrift steht jede in einer eigenen Zeile.
 */
function Stat({ value, label: many, one = many, empty, icon, color }: { value: number; label: string; one?: string; empty: string; icon: IconName; color: string }) {
  const { c } = useTheme();
  const large = useLargeText();
  const label = value === 1 ? one : many;
  return (
    <View accessible role="group" accessibilityLabel={value ? `${value} ${label}` : empty}
      style={large ? { flexDirection: 'row', alignItems: 'center', padding: 10, gap: 12 } : { flex: 1, alignItems: 'center', paddingVertical: 6, paddingHorizontal: 6, gap: 2 }}>
      <Icon name={icon} size={22} color={value ? color : c.soft} />
      {value ? (
        <>
          <T size={30} weight="800" color={c.ink}>{value}</T>
          <T size={15} color={c.soft} center={!large} style={large && { flex: 1 }}>{label}</T>
        </>
      ) : (
        <T size={15} color={c.soft} center={!large} style={large ? { flex: 1 } : { marginTop: 4 }}>{empty}</T>
      )}
    </View>
  );
}

const WORDS_BY_LEVEL = LEVELS.map((l) => WORDS.filter((w) => w.level === l));

/** Wortschatz je HSK-Stufe und die zuletzt geübten Wörter (kurz; der ganze Verlauf hat einen eigenen Bildschirm). */
function Vocabulary() {
  const { c } = useTheme();
  const cards = useApp((x) => x.cards);
  const levels = useMemo(() => LEVELS.map((l, i) => ({ l, t: tally(WORDS_BY_LEVEL[i], cards) })), [cards]);
  // Kurz und immer gleich hoch: zwei Tage mit je 12 Wörtern. Mehr steht unter „Ganzer Verlauf“, damit hier nichts springt.
  const allDays = useMemo(() => recentDays(cards, 3), [cards]);
  const days = allDays.slice(0, 2);
  const hasMore = allDays.length > 2 || days.some((d) => d.words.length > 12);
  const all = levels.reduce((a, { t }) => ({ known: a.known + t.known, learning: a.learning + t.learning, open: a.open + t.open, total: a.total + t.total }),
    { known: 0, learning: 0, open: 0, total: 0 });
  return (
    <>
      <View style={{ gap: 8 }}>
        <T variant="heading" style={{ marginLeft: 4, marginTop: 12 }}>Wortschatz</T>
        <Card style={{ gap: 14 }}>
          <TallyLegend t={all} />
          {levels.map(({ l, t }) => (
            <View key={l} accessible role="group" accessibilityLabel={`HSK ${l}: ${t.total} Wörter, ${tallyText(t)}`} style={{ gap: 6 }}>
              <Row apart>
                <T variant="label">HSK {l}</T>
                <T variant="small" color={c.soft}>{t.known + t.learning} von {t.total} gelernt</T>
              </Row>
              <TallyBar t={t} />
            </View>
          ))}
        </Card>
        <T variant="small" color={c.soft} style={{ marginLeft: 4 }}>Am Lernen: in deiner Wiederholung. Sicher: über Wochen gewusst.</T>
      </View>
      <View style={{ gap: 8 }}>
        <T variant="heading" style={{ marginLeft: 4, marginTop: 12 }}>Verlauf</T>
        <Card style={{ gap: 16 }}>
          {days.length === 0 && <T color={c.soft}>Hier stehen deine geübten Wörter, Tag für Tag.</T>}
          <HistoryDays days={days} perDay={12} />
          {hasMore && (
            <ListItem icon="history" iconBg={c.redBg} iconColor={c.red} title="Ganzer Verlauf" subtitle="Alle geübten Wörter der letzten Wochen"
              onPress={() => router.push('/verlauf')} />
          )}
        </Card>
      </View>
    </>
  );
}

function Setting({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 8, paddingVertical: 10 }}>
      <T variant="label">{title}</T>
      {children}
      {hint && <T variant="small" color={c.soft}>{hint}</T>}
    </View>
  );
}

/** Tägliche Erinnerung: Schalter, darunter die Uhrzeit. Erlaubnis wird erst beim Einschalten erfragt. */
function Reminder() {
  const { c } = useTheme();
  const s = useApp((x) => x.settings);
  const [denied, setDenied] = useState(false);
  const blocked = useReminderBlocked(s.reminder || denied, useNow());
  if (!reminderSupported) return null;
  const toggle = async (on: boolean) => {
    if (!on) { actions.updateSettings({ reminder: false }); return; }
    const ok = await askReminderPermission().catch(() => false);
    setDenied(!ok);
    if (!ok) return;
    actions.updateSettings({ reminder: true });
    confirmReminder(s.reminderHour).catch(() => {});
  };
  return (
    <>
      <SwitchItem icon="bell-outline" iconBg={c.goldBg} iconColor={c.gold} title="Tägliche Erinnerung" subtitle={reminderLabel(s.reminder, s.reminderHour)}
        value={s.reminder} onChange={(v) => { void toggle(v); }} testID="reminder-switch" />
      {blocked && (
        <ListItem icon="bell-off-outline" title="Benachrichtigungen sind aus" subtitle="In den Einstellungen des Handys für Dúdu erlauben"
          onPress={openNotificationSettings} />
      )}
      {s.reminder && (
        <Setting title="Uhrzeit" hint="Hast du an dem Tag schon gelernt, bleibt Dúdu still.">
          <Segmented options={HOURS} value={s.reminderHour} onChange={(h) => actions.updateSettings({ reminderHour: h })} />
        </Setting>
      )}
    </>
  );
}

export default function Me() {
  const now = useNow();
  const { c } = useTheme();
  const large = useLargeText();
  const s = useApp((x) => x.settings);
  const p = useApp((x) => x.progress);
  const cards = useApp((x) => x.cards);
  const known = Object.values(cards).filter((k) => wordStatus(k) === 'known').length;
  const withTexts = levelsWithTexts();
  const levelHint = s.level && !withTexts.includes(s.level)
    ? `Für HSK ${s.level} kommen die Texte bald. Bis dahin gibt es Texte der Stufe darunter.` : undefined;

  return (
    <Screen>
      <T variant="display">Mein Fortschritt</T>
      <Card style={{ flexDirection: large ? 'column' : 'row', paddingHorizontal: 8, paddingVertical: 12 }}>
        <Stat value={currentStreak(p.streak, p.lastDay, dayKey(now))} label="Tage in Folge" one="Tag in Folge" empty="Serie beginnt heute" icon="fire" color={c.gold} />
        <View style={{ [large ? 'height' : 'width']: 1, backgroundColor: c.line }} />
        <Stat value={p.readTexts.length} label="Siegel" empty="Dein erstes Siegel wartet" icon="seal-variant" color={c.red} />
        <View style={{ [large ? 'height' : 'width']: 1, backgroundColor: c.line }} />
        <Stat value={known} label="Wörter sicher" one="Wort sicher" empty="Sichere Wörter folgen bald" icon="check-decagram" color={c.jade} />
      </Card>

      <Columns left={<Vocabulary />} right={<>
      <Section title="Lernen">
        <Setting title="Meine HSK-Stufe" hint={levelHint}>
          <Segmented options={LEVELS.map((l) => ({ value: l, label: String(l), a11y: `HSK ${l}` }))} value={s.level ?? 1}
            onChange={(l) => actions.updateSettings({ level: l })} />
        </Setting>
        <Setting title="Tagesziel">
          <Segmented options={GOALS} value={s.dailyGoalMin} onChange={(g) => actions.updateSettings({ dailyGoalMin: g })} />
        </Setting>
        <Reminder />
      </Section>

      <Section title="Lesen und Hören">
        <Setting title="Pinyin über den Zeichen" hint="„Neue“ zeigt Pinyin nur bei Wörtern, die du noch nicht sicher kannst.">
          <Segmented options={PINYIN} value={s.pinyin} onChange={(m) => actions.updateSettings({ pinyin: m })} />
        </Setting>
        <Setting title="Stimme" hint="Beide sprechen Hochchinesisch. Beim Wechseln hörst du eine Probe.">
          <Segmented options={VOICES.map((v) => ({ value: v.id, label: v.label }))} value={s.voice}
            onChange={(v) => { actions.updateSettings({ voice: v }); speakSentence('h1-wang-jia', 0, '我叫王明。'); }} />
        </Setting>
        <Setting title="Wie langsam beim langsamen Vorlesen?">
          <Segmented options={SPEEDS} value={s.slowRate} onChange={(v) => actions.updateSettings({ slowRate: v })} />
        </Setting>
        <SwitchItem icon="translate" title="Deutsche Übersetzung immer zeigen" subtitle="Sonst erst nach Antippen"
          value={s.showTranslation} onChange={(v) => actions.updateSettings({ showTranslation: v })} />
      </Section>

      <Section title="Aussehen">
        <Setting title="Hell oder dunkel" hint="„Automatisch“ folgt der Einstellung deines Geräts.">
          <Segmented options={LOOKS} value={s.appearance} onChange={(v) => actions.updateSettings({ appearance: v })} />
        </Setting>
        <Setting title="Schriftgröße">
          <Segmented options={SIZES} value={s.fontScale < 1 ? 1 : s.fontScale} onChange={(v) => actions.updateSettings({ fontScale: v })} />
        </Setting>
      </Section>

      <Section title="Hilfe">
        <ListItem icon="school-outline" iconBg={c.redBg} iconColor={c.red} title="Einführung ansehen"
          subtitle="Lesen, Hören, Nachsprechen, Dranbleiben" onPress={() => router.push('/tour')} />
        <ListItem icon="message-processing-outline" iconBg={c.goldBg} iconColor={c.gold} title="Feedback geben"
          subtitle="Schreiben oder sprechen, was dir auffällt" onPress={() => router.push({ pathname: '/feedback', params: { from: '/me' } })} />
      </Section>

      <Section title="Über Dúdu">
        <ListItem icon="information-outline" title={`Version ${Updates.runtimeVersion ?? 'dev'}`}
          subtitle={Updates.updateId ? `Update ${Updates.updateId.slice(0, 8)}` : 'Kostenlos und Open Source'} />
        <ListItem icon="shield-check-outline" iconBg={c.jadeBg} iconColor={c.jade} title={WEB ? 'Dein Lernstand bleibt in diesem Browser' : 'Dein Lernstand bleibt auf diesem Handy'}
          subtitle={WEB ? 'Kein Konto, kein Tracking. Die Seite liegt bei GitHub. Beim Nachsprechen schickt der Browser deine Stimme an seinen Anbieter, zum Beispiel Google.'
            : 'Kein Konto, kein Tracking. Beim Start fragt Dúdu beim Dienst Expo nach Updates. Beim Nachsprechen hilft die Spracherkennung des Handys, je nach Gerät über das Internet.'} />
        <ListItem icon="book-information-variant" title="Quellen und Lizenzen" subtitle="Wörter, Zeichen, Stimmen, Schriften, Programm" onPress={() => router.push('/lizenzen')} />
      </Section>
      </>} />
    </Screen>
  );
}

import { router } from 'expo-router';
import * as Updates from 'expo-updates';
import { VOICES } from '@/lib/audio-index';
import { speakSentence } from '@/lib/speech';
import { useMemo, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { LEVELS, levelsWithTexts, lookupWord, WORDS } from '@/lib/data';
import { dayLabel, recentDays, tally } from '@/lib/progress';
import { REMINDER_HOURS, reminderLabel } from '@/lib/reminder';
import { currentStreak } from '@/lib/days';
import { wordStatus } from '@/lib/srs';
import { actions, useApp, type PinyinMode } from '@/lib/store';
import { Button, Card, Icon, ListItem, PressableScale, Row, Screen, Section, Segmented, T, type IconName } from '@/ui/kit';
import { TallyBar, TallyLegend, tallyText } from '@/ui/progress';
import { askReminderPermission, confirmReminder, openNotificationSettings, reminderSupported } from '@/ui/reminder';
import { useTheme, zh } from '@/ui/theme';
import { WordSheet } from '@/ui/word-sheet';
import type { TextToken } from '@/lib/types';

const PINYIN: { value: PinyinMode; label: string }[] = [{ value: 'all', label: 'Immer' }, { value: 'new', label: 'Neue' }, { value: 'off', label: 'Aus' }];
const SIZES = [{ value: 1, label: 'Normal' }, { value: 1.2, label: 'Groß' }, { value: 1.4, label: 'Sehr groß' }];
const SPEEDS = [{ value: 0.5, label: 'Sehr' }, { value: 0.7, label: 'Mittel' }, { value: 0.85, label: 'Etwas' }];
const GOALS = [5, 10, 15, 20].map((g) => ({ value: g, label: `${g} Min.` }));
const HOURS = REMINDER_HOURS.map((h) => ({ value: h as number, label: `${h} Uhr` }));

/**
 * Kennzahl unter „Ich“. Bei 0 steht statt der Zahl ein kurzer Satz, der Lust macht (gestaltung.md, Grundsatz 5:
 * kein „0 Tage“, Zahlen nur, wenn sie freuen).
 */
function Stat({ value, label, empty, icon, color }: { value: number; label: string; empty: string; icon: IconName; color: string }) {
  const { c } = useTheme();
  return (
    <View accessible accessibilityLabel={value ? `${value} ${label}` : empty} style={{ flex: 1, alignItems: 'center', paddingVertical: 6, gap: 2 }}>
      <Icon name={icon} size={22} color={value ? color : c.soft} />
      {value ? (
        <>
          <T size={30} weight="800" color={c.ink} style={{ lineHeight: 38 }}>{value}</T>
          <T size={15} color={c.soft} center>{label}</T>
        </>
      ) : (
        <T size={15} color={c.soft} center style={{ marginTop: 4 }}>{empty}</T>
      )}
    </View>
  );
}

const WORDS_BY_LEVEL = LEVELS.map((l) => WORDS.filter((w) => w.level === l));

/** Wortschatz je HSK-Stufe und Verlauf der zuletzt geübten Wörter. */
function Vocabulary() {
  const { c, hz } = useTheme();
  const cards = useApp((x) => x.cards);
  const [sheet, setSheet] = useState<TextToken | null>(null);
  const levels = useMemo(() => LEVELS.map((l, i) => ({ l, t: tally(WORDS_BY_LEVEL[i], cards) })), [cards]);
  // Verlauf kompakt: erst zwei Tage mit je 12 Wörtern, auf Wunsch mehr. Sonst füllt er bei viel Übung die ganze Seite.
  const [more, setMore] = useState(false);
  const allDays = useMemo(() => recentDays(cards, 7), [cards]);
  const days = more ? allDays : allDays.slice(0, 2);
  const perDay = more ? 40 : 12;
  const all = levels.reduce((a, { t }) => ({ known: a.known + t.known, learning: a.learning + t.learning, open: a.open + t.open, total: a.total + t.total }),
    { known: 0, learning: 0, open: 0, total: 0 });
  return (
    <>
      <View style={{ gap: 8 }}>
        <T variant="heading" style={{ marginLeft: 4, marginTop: 12 }}>Wortschatz</T>
        <Card style={{ gap: 14 }}>
          <TallyLegend t={all} />
          {levels.map(({ l, t }) => (
            <View key={l} accessible accessibilityLabel={`HSK ${l}: ${t.total} Wörter, ${tallyText(t)}`} style={{ gap: 6 }}>
              <Row style={{ justifyContent: 'space-between' }}>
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
          {days.map((d) => (
            <View key={d.day} style={{ gap: 8 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <T variant="label">{dayLabel(d.day)}</T>
                <T variant="small" color={c.soft}>{d.words.length} {d.words.length === 1 ? 'Wort' : 'Wörter'}</T>
              </Row>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {d.words.slice(0, perDay).map((w) => {
                  const info = lookupWord(w.hanzi);
                  return (
                    <PressableScale key={w.hanzi} label={`${w.hanzi}${info ? `, ${info.pinyin}` : ''}, ${w.status === 'known' ? 'sicher' : 'am Lernen'}`}
                      onPress={() => setSheet({ w: w.hanzi, p: info?.pinyin ?? '', l: info?.level })}
                      style={{ minHeight: 48, minWidth: 48, paddingHorizontal: 10, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
                        backgroundColor: w.status === 'known' ? c.jadeBg : c.goldBg }}>
                      <Text style={{ fontFamily: zh[500], fontSize: hz(22), lineHeight: hz(30), color: c.ink }}>{w.hanzi}</Text>
                    </PressableScale>
                  );
                })}
                {d.words.length > perDay && <T variant="small" color={c.soft} style={{ alignSelf: 'center', marginLeft: 4 }}>und {d.words.length - perDay} weitere</T>}
              </View>
            </View>
          ))}
          {(allDays.length > 2 || allDays.some((d) => d.words.length > 12)) && (
            <Button title={more ? 'Weniger zeigen' : 'Mehr zeigen'} kind="secondary" onPress={() => setMore(!more)} />
          )}
        </Card>
      </View>
      <WordSheet token={sheet} onClose={() => setSheet(null)} />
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
      <ListItem icon="bell-outline" iconBg={c.goldBg} iconColor={c.gold} title="Tägliche Erinnerung" subtitle={reminderLabel(s.reminder, s.reminderHour)}
        right={<Switch value={s.reminder} onValueChange={(v) => { void toggle(v); }}
          trackColor={{ true: c.red, false: c.line }} thumbColor="#ffffff" accessibilityLabel="Tägliche Erinnerung" />} />
      {denied && (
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
  const { c } = useTheme();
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
      <Card style={{ flexDirection: 'row', paddingHorizontal: 8, paddingVertical: 12 }}>
        <Stat value={currentStreak(p.streak, p.lastDay)} label="Tage in Folge" empty="Serie beginnt heute" icon="fire" color={c.gold} />
        <View style={{ width: 1, backgroundColor: c.line }} />
        <Stat value={p.readTexts.length} label="Siegel" empty="Dein erstes Siegel wartet" icon="seal-variant" color={c.red} />
        <View style={{ width: 1, backgroundColor: c.line }} />
        <Stat value={known} label="Wörter sicher" empty="Sichere Wörter folgen bald" icon="check-decagram" color={c.jade} />
      </Card>

      <Vocabulary />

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
        <Setting title="Schriftgröße">
          <Segmented options={SIZES} value={s.fontScale < 1 ? 1 : s.fontScale} onChange={(v) => actions.updateSettings({ fontScale: v })} />
        </Setting>
        <Setting title="Stimme" hint="Beide sprechen Hochchinesisch. Beim Wechseln hörst du eine Probe.">
          <Segmented options={VOICES.map((v) => ({ value: v.id, label: v.label }))} value={s.voice}
            onChange={(v) => { actions.updateSettings({ voice: v }); speakSentence('h1-wang-jia', 0, '我叫王明。'); }} />
        </Setting>
        <Setting title="Wie langsam beim langsamen Vorlesen?">
          <Segmented options={SPEEDS} value={s.slowRate} onChange={(v) => actions.updateSettings({ slowRate: v })} />
        </Setting>
        <ListItem icon="translate" title="Deutsche Übersetzung immer zeigen" subtitle="Sonst erst nach Antippen"
          right={<Switch value={s.showTranslation} onValueChange={(v) => actions.updateSettings({ showTranslation: v })}
            trackColor={{ true: c.red, false: c.line }} thumbColor="#ffffff" accessibilityLabel="Übersetzung immer zeigen" />} />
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
        <ListItem icon="shield-check-outline" iconBg={c.jadeBg} iconColor={c.jade} title="Deine Daten bleiben auf diesem Handy" subtitle="Kein Konto, kein Tracking" />
      </Section>
      <T variant="small" color={c.soft}>Vokabeln: complete-hsk-vocabulary (MIT), Deutsch: HanDeDict (CC BY-SA 2.0), Englisch: CC-CEDICT. Schriften: Figtree und Noto Serif SC (beide OFL).</T>
    </Screen>
  );
}

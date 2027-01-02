// Tägliche Erinnerung (Issue #99, Elias 18.12.2026): reine Logik, ohne Plattform.
// Vorbild Duolingo, aber sparsam („protect the channel“): höchstens eine am Tag, keine, wenn heute schon gelernt
// wurde, und nur für die nächsten Tage. Wer die App eine Woche nicht öffnet, bekommt keine weiteren Nachrichten.

import { dayKey } from './days';

/** Wählbare Uhrzeiten (volle Stunden). */
export const REMINDER_HOURS = [8, 12, 18, 20] as const;
export const DEFAULT_REMINDER_HOUR = 18;
/** So viele Tage im Voraus wird geplant. Jeder App-Start plant neu. */
export const REMINDER_DAYS = 7;

/**
 * Zeitpunkte der nächsten Erinnerungen: je Tag einer zur vollen Stunde `hour`, nur in der Zukunft,
 * heute nicht, wenn schon gelernt wurde.
 */
export function reminderTimes(now: Date, hour: number, learnedToday: boolean, days = REMINDER_DAYS): Date[] {
  const out: Date[] = [];
  for (let d = 0; d < days; d++) {
    if (d === 0 && learnedToday) continue;
    const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, hour, 0, 0, 0);
    if (t.getTime() > now.getTime()) out.push(t);
  }
  return out;
}

/**
 * Kennung der täglichen Erinnerung. In der Leiste von Android zählt nur der Teil vor dem @ (modules/on-time-reminder): Die neue ersetzt
 * die vom Vortag. Sonst wartet nach ein paar Tagen Pause ein ganzer Stapel.
 */
export const DAILY = 'erinnerung';
export const reminderId = (day: Date): string => `${DAILY}@${dayKey(day)}`;

/**
 * Die Uhrzeit eines Termins ohne Zeitzone, „2027-01-02T18:00“. Sie reist als `at` in den Daten der Mitteilung mit: Nach einem Flug legt
 * modules/on-time-reminder den Termin auf dieselbe Uhrzeit am neuen Ort.
 */
export const clockTime = (date: Date): string => `${dayKey(date)}T${date.toTimeString().slice(0, 5)}`;

const TEXTS = [
  'Eine kurze Geschichte wartet auf dich.',
  'Fünf Minuten Chinesisch? Familie Wang ist schon da.',
  'Zeit für ein bisschen Lesen und Hören.',
  'Ein paar Wörter wiederholen, dann sitzen sie.',
  'Heute ein Satz zum Nachsprechen?',
  'Ein Siegel mehr in deinem Buch?',
  'Ein Zeichen schreiben, Strich für Strich.',
] as const;

/** Inhalt der Erinnerung für einen Tag: wechselt täglich, ermutigt, nie mit Druck. */
export function reminderContent(day: Date): { title: string; body: string } {
  const n = Math.floor(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 864e5);
  return { title: 'Zeit für Chinesisch', body: TEXTS[((n % TEXTS.length) + TEXTS.length) % TEXTS.length] };
}

/** Kurzer Text unter dem Schalter, z. B. „Jeden Tag um 18 Uhr“. */
export const reminderLabel = (on: boolean, hour: number): string =>
  on ? `Jeden Tag um ${hour} Uhr` : 'Aus';

/** Text der Bestätigung beim Einschalten, z. B. „Dúdu meldet sich jeden Tag um 18 Uhr.“ */
export const reminderConfirmText = (hour: number): string =>
  `Dúdu meldet sich jeden Tag um ${hour} Uhr, außer du hast schon gelernt.`;

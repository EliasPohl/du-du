// Feedback zur App: reine Funktionen für Nachricht und vorausgefüllten GitHub-Issue-Link.
// Es gibt keinen Schlüssel im Client. Gesendet wird nur, wenn die Person selbst „Teilen“ oder „Issue“ antippt.

export const REPO_URL = 'https://github.com/EliasPohl/du-du';
/** Web-Vorschau auf GitHub Pages (Workflow web-vorschau.yml). */
export const WEB_URL = 'https://eliaspohl.github.io/du-du/';

export type FeedbackContext = {
  /** Bildschirm, von dem aus Feedback geöffnet wurde, z. B. „/lesson/h1-wang-jia“. */
  screen?: string;
  /** z. B. „web“, „android“, „ios“. */
  platform: string;
  version: string;
  /** Datum als ISO-Text, für Tests fest vorgebbar. */
  date: string;
};

/** Browser grob benennen, ohne den ganzen User-Agent weiterzugeben. */
export function deviceHint(userAgent: string | undefined): string | undefined {
  if (!userAgent) return undefined;
  if (/iPhone|iPad|iPod/.test(userAgent)) return 'iPhone/iPad';
  if (/Android/.test(userAgent)) return 'Android';
  if (/Macintosh/.test(userAgent)) return 'Mac';
  if (/Windows/.test(userAgent)) return 'Windows';
  return undefined;
}

/** Erste Zeile, gekürzt, als Titel. */
export function feedbackTitle(text: string): string {
  const first = text.trim().split(/\n/)[0].replace(/\s+/g, ' ').trim();
  if (!first) return 'Feedback';
  return `Feedback: ${first.length > 60 ? `${first.slice(0, 57).trimEnd()}…` : first}`;
}

function contextLines(ctx: FeedbackContext): string[] {
  return [
    ctx.screen ? `Bildschirm: ${ctx.screen}` : undefined,
    `Gerät: ${ctx.platform}`,
    `Version: ${ctx.version}`,
    `Datum: ${ctx.date.slice(0, 10)}`,
  ].filter((l): l is string => !!l);
}

/** Text für Teilen per Nachricht (WhatsApp, iMessage …). */
export function feedbackMessage(text: string, ctx: FeedbackContext): string {
  return [`Dúdu-Feedback:`, text.trim(), '', ...contextLines(ctx).map((l) => `(${l})`)].join('\n');
}

/** Grenze für die Länge des Links; GitHub und Browser schneiden sehr lange Adressen ab. */
const MAX_BODY = 6000;

/** Vorausgefüllter Link „Neues Issue“ mit Text, Bildschirm, Gerät und Version. */
export function issueUrl(text: string, ctx: FeedbackContext): string {
  let body = text.trim();
  if (body.length > MAX_BODY) body = `${body.slice(0, MAX_BODY)}\n\n[… gekürzt]`;
  const full = [body, '', '---', ...contextLines(ctx).map((l) => `- ${l}`), '- Quelle: Feedback-Knopf in der App'].join('\n');
  const q = new URLSearchParams({ title: feedbackTitle(text), body: full, labels: 'feedback' });
  return `${REPO_URL}/issues/new?${q.toString()}`;
}

/** Diktat zusammensetzen: fester Teil plus gerade erkannter Abschnitt. */
export function joinDictation(base: string, heard: string): string {
  const h = heard.trim();
  if (!h) return base;
  if (!base.trim()) return h;
  return /\s$/.test(base) ? `${base}${h}` : `${base} ${h}`;
}

/** Nachricht zu einem Absturz für das Teilen-Menü: Name und Meldung gekürzt, kein Stapel (Pfade bleiben privat). */
export function errorReport(error: { name?: string; message?: string }, ctx: FeedbackContext): string {
  const msg = `${error.name || 'Error'}: ${error.message ?? ''}`.trim().slice(0, 300);
  return feedbackMessage(`Fehler in der App: ${msg}`, ctx);
}

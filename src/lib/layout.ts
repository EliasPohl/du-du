/** Aufteilung der Web-Version nach Fensterbreite und Regeln für Tastenkürzel (ADR 0009). Reine Logik. */
export const WIDE_FROM = 1000;
export const PANEL_FROM = 1180;

export interface Layout { wide: boolean; panel: boolean }

export function layoutFor(width: number, web: boolean): Layout {
  return { wide: web && width >= WIDE_FROM, panel: web && width >= PANEL_FROM };
}

/** Menüpunkt, zu dem eine Adresse gehört, damit das Menü auch auf Unterseiten zeigt, wo man ist. */
export function sectionOf(path: string): string {
  const first = path.split(/[/?#]/)[1] ?? '';
  if (first === 'words' || first === 'review') return '/words';
  if (first === 'schreiben' || first === 'write') return '/schreiben';
  if (first === 'me' || first === 'verlauf' || first === 'feedback') return '/me';
  return '/';
}

/** Große Systemschrift: Ab hier reicht der Platz nebeneinander oft nicht mehr, Kacheln und Zahlen stehen dann untereinander. */
export const LARGE_TEXT_FROM = 1.3;
export const isLargeText = (fontScale: number) => fontScale >= LARGE_TEXT_FROM;

/**
 * Zeilenhöhe in sp. Android ab 14 (`uneven`) vergrößert große Werte weniger als kleine und rechnet Schrift und Zeilenhöhe getrennt um.
 * Die Zeilen wachsen darum weniger als die Buchstaben: Bei doppelter Schrift hätte ein Titel nur noch das 1,06-Fache, und auf dem „Ü“
 * fehlten die Punkte. Ab 30 sp wächst beides kaum noch, dort passt es wieder.
 */
export const lineHeightFor = (size: number, ratio: number, fontScale: number, uneven: boolean) =>
  Math.round(size * ratio * (uneven && size < 30 && isLargeText(fontScale) ? 1.2 : 1));

/**
 * Abstand unter dem Letzten auf einer Seite oder in einem Fenster, das bis zum unteren Rand reicht: so viel wie gewünscht (`least`) und
 * immer 12 dp über der Leiste des Handys (`bar`). Mit Wischgesten ist sie 24 dp hoch, mit drei Tasten 48. Dort lag der letzte Knopf dahinter.
 */
export const roomBelow = (least: number, bar: number) => Math.max(least, bar + 12);

type Key = Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'repeat'>;

/** Name der gedrückten Taste, oder null, wenn sie gerade kein Kürzel sein darf. */
export function shortcutKey(e: Key, at: { typing: boolean; tabbed: boolean; dialog: boolean }): string | null {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || at.typing || at.dialog) return null;
  const key = e.key === ' ' ? 'Space' : e.key.length === 1 ? e.key.toLowerCase() : e.key;
  return at.tabbed && key === 'Space' ? null : key;
}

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

type Key = Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'repeat'>;

/** Name der gedrückten Taste, oder null, wenn sie gerade kein Kürzel sein darf. */
export function shortcutKey(e: Key, at: { typing: boolean; tabbed: boolean; dialog: boolean }): string | null {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || at.typing || at.dialog) return null;
  const key = e.key === ' ' ? 'Space' : e.key.length === 1 ? e.key.toLowerCase() : e.key;
  return at.tabbed && key === 'Space' ? null : key;
}

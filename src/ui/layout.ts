import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { PixelRatio, Platform, useWindowDimensions, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isLargeText, layoutFor, lineHeightFor, roomBelow, shortcutKey } from '@/lib/layout';

// Laptop-Ansicht der Web-Version (ADR 0009). In der App auf dem Handy ändert sich nichts.
const WEB = Platform.OS === 'web' && typeof window !== 'undefined';

/** Maus oder Touchpad vorhanden? Dann passen Tastatur-Hinweise und „Maus“ in den Texten. */
export const hasMouse = WEB && typeof window.matchMedia === 'function' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Womit man hier schreibt, für die Texte der Schreib-Übung. */
export const WRITE_WITH = hasMouse ? 'mit Maus, Stift oder Finger' : 'mit Stift oder Finger';

/** `wide`: Menü links und zwei Spalten. `panel`: daneben ist noch Platz für die Wort-Erklärung. */
export function useLayout() {
  const { width } = useWindowDimensions();
  return layoutFor(width, WEB);
}

/** Abstand nach unten, damit nichts hinter der Leiste des Handys liegt. Fenster (`SheetFrame`) reichen auf Android immer bis dahinter. */
export const useRoomBelow = (least: number) => roomBelow(least, useSafeAreaInsets().bottom);

/** Für eine Liste, über deren Ende eine feste Leiste liegt: Geht man mit der Tabulator-Taste weiter, rückt der Browser das Ziel über die Leiste statt dahinter. */
export const aboveBar = (height: number) => (WEB ? { scrollPaddingBottom: height } as ViewStyle : undefined);

/** Höchstens doppelt so groß, wie Android es macht und WCAG 1.4.4 verlangt. Das iPhone ginge bis zum 3,6-Fachen, da passt kein Wort mehr in die Zeile. */
export const MAX_SCALE = 2;
/** Große Systemschrift: Was sonst nebeneinander steht, kommt untereinander. Bei normaler Schrift ändert sich nichts. */
export const useLargeText = () => isLargeText(useWindowDimensions().fontScale);

const UNEVEN = Platform.OS === 'android' && Number(Platform.Version) >= 34;
/** Zeilenhöhe zu einer Schriftgröße, siehe lineHeightFor. Ohne Hook, weil jeder Text sie braucht: Ändert man die Schrift im System, startet Android die Bildschirme neu. */
export const lineFor = (size: number, ratio: number) => lineHeightFor(size, ratio, PixelRatio.getFontScale(), UNEVEN);
/** Bei großer Schrift trennt Android lange Wörter mit Bindestrich, sonst bräche „Einstellungen“ irgendwo um. */
export const hyphens = () => (isLargeText(PixelRatio.getFontScale()) ? 'normal' : 'none');

// Mit Tab angesteuerte Knöpfe behalten Leertaste und Pfeile. Nach einem Mausklick gelten die Kürzel.
let byTab = false;
if (WEB) {
  window.addEventListener('keydown', (e) => { if (e.key === 'Tab') byTab = true; }, true);
  // react-native-web lässt die Leertaste nur bei Knöpfen wirken, nicht bei Schaltern, Auswahl und Menü.
  window.addEventListener('keydown', (e) => {
    const el = document.activeElement as HTMLElement | null;
    if (e.key !== ' ' || e.repeat || !byTab || el?.tagName !== 'DIV' || !/^(checkbox|radio|tab)$/.test(el.getAttribute('role') ?? '')) return;
    e.preventDefault();
    el.click();
  }, true);
  window.addEventListener('pointerdown', () => { byTab = false; }, true);
}

/** Tastenkürzel, solange dieser Bildschirm vorn ist. Schlüssel: „Space“, „ArrowLeft“, „a“ … */
export function useShortcuts(keys: Record<string, (() => void) | undefined>) {
  const focused = useIsFocused();
  useEffect(() => {
    if (!WEB || !focused) return;
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null;
      const key = shortcutKey(e, {
        typing: !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)),
        tabbed: byTab && !!el && el !== document.body,
        dialog: !!document.querySelector('[aria-modal="true"]'),
      });
      const run = key ? keys[key] : undefined;
      if (!run) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      el?.blur(); // sonst löst die Leertaste zusätzlich den zuletzt angeklickten Knopf aus
      run();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });
}

import PagerView from 'react-native-pager-view';

/**
 * Alle vier Reiter bleiben nebeneinander liegen. Sonst hält der Umblätterer nur die Seite daneben bereit, und eine weiter entfernte
 * bleibt manchmal unsichtbar über der sichtbaren liegen: Dann reagiert die Startseite nicht auf Tippen (Issue #147).
 * TopTabs reicht die Einstellung nicht durch, darum steht sie hier als Vorgabe. Was in den Seiten steht, wird trotzdem erst gebaut,
 * wenn man hingeht (`lazy` in `(tabs)/_layout.tsx`).
 */
export const PAGES_KEPT = 3;
Object.assign(PagerView, { defaultProps: { offscreenPageLimit: PAGES_KEPT } });

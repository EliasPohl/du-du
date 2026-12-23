import type { IconName } from './kit';

/** Icon je Themenfeld (statt Emoji). */
export const THEME_ICON: Record<string, IconName> = {
  familie: 'account-group', essen: 'food-variant', zeit: 'clock-outline', zahlen: 'numeric', orte: 'map-marker-outline',
  verkehr: 'train-car', wohnen: 'home-outline', arbeit: 'briefcase-outline', koerper: 'heart-pulse', natur: 'leaf',
  gefuehle: 'emoticon-happy-outline', einkaufen: 'shopping-outline', freizeit: 'bike', sprache: 'translate',
  sagen: 'script-text-outline', grammatik: 'puzzle-outline', sonstiges: 'dots-horizontal-circle-outline',
};
export const themeIcon = (id: string): IconName => THEME_ICON[id] ?? 'tag-outline';

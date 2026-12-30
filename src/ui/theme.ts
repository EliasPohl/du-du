import { useColorScheme } from 'react-native';
import { useApp } from '@/lib/store';

// Farben aus dem Prototyp: warmes Papier, Chinesisch-Rot, Gold und Jade.
// Kontraste sind in src/ui/__tests__/contrast.test.ts geprüft (Text ≥ 4,5 : 1).
// red = rote Schrift und rote Symbole, redFill = rote Fläche mit weißer Schrift darauf.
// paper = Seite, card = ruhige Fläche ohne Rand, raised = hervorgehobenes Element auf einer Fläche (z. B. gewählte Option).
export const light = {
  bg: '#efe6da', paper: '#fffdfa', card: '#f6f0e8', raised: '#ffffff', ink: '#2a1d18', soft: '#6b5a51', line: '#ebe2d7',
  red: '#b81f2d', redFill: '#b81f2d', red2: '#8f1520', redBg: '#fbe9e6', gold: '#8a5d06', goldBg: '#fbf0d9',
  jade: '#24694d', jadeBg: '#e3f2ea', onRed: '#ffffff', scrim: 'rgba(42,29,24,0.45)', shadow: '#5a3422',
};
export const dark: typeof light = {
  bg: '#110d0b', paper: '#17120f', card: '#241d19', raised: '#352b25', ink: '#f6ece3', soft: '#c4b3a9', line: '#342b26',
  red: '#e85a63', redFill: '#e85a63', red2: '#b8323c', redBg: '#3a2020', gold: '#e8b55a', goldBg: '#3a2f1c',
  jade: '#6cc89c', jadeBg: '#1d3328', onRed: '#ffffff', scrim: 'rgba(0,0,0,0.6)', shadow: '#000000',
};

export type Colors = typeof light;

/** Schriften: Figtree für Latein, Noto Serif SC (Song-Stil, auf die App-Zeichen verkleinert) für Hanzi. */
export const font = {
  400: 'Figtree-400', 500: 'Figtree-600', 600: 'Figtree-600', 700: 'Figtree-700', 800: 'Figtree-800',
} as const;
export const zh = { 500: 'NotoSerifSC-500', 700: 'NotoSerifSC-700' } as const;
export type Weight = keyof typeof font;

/** Typo-Skala (sp). Fließtext nie unter 17. */
export const type = {
  display: { size: 32, weight: 800 as Weight },
  title: { size: 24, weight: 700 as Weight },
  heading: { size: 20, weight: 700 as Weight },
  body: { size: 18, weight: 400 as Weight },
  label: { size: 17, weight: 600 as Weight },
  small: { size: 15, weight: 400 as Weight },
  caption: { size: 15, weight: 700 as Weight },
};
export type TypeName = keyof typeof type;

export function useTheme() {
  const system = useColorScheme();
  const pref = useApp((s) => s.settings.appearance);
  const scheme = pref === 'system' ? system : pref;
  const fontScale = useApp((s) => s.settings.fontScale);
  const c = scheme === 'dark' ? dark : light;
  return { c, dark: scheme === 'dark', hz: (size: number) => Math.round(size * fontScale) };
}

export const radius = { s: 12, m: 18, l: 24 };
export const space = (n: number) => n * 4;
/** Mindestgrößen für Touch-Ziele (dp). */
export const touch = { min: 48, main: 56 };
/** Breiteste Inhaltsspalte in dp. Darüber (Tablet, quer, Browser) bleibt die Spalte mittig, wie bei Lese-Apps üblich. */
export const maxContentWidth = 720;
/** Laptop-Ansicht (src/ui/layout.ts): Platz für zwei Spalten neben dem Menü. */
export const maxWideWidth = 1080;

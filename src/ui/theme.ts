import { useColorScheme } from 'react-native';
import { useApp } from '@/lib/store';

// Farben aus dem Prototyp: warmes Papier, Chinesisch-Rot, Gold und Jade.
const light = {
  bg: '#efe6da', paper: '#fffaf4', card: '#ffffff', ink: '#2a1d18', soft: '#76655c', line: '#eadfd3',
  red: '#b81f2d', red2: '#8f1520', redBg: '#fbe9e6', gold: '#a8730f', goldBg: '#fbf0d9',
  jade: '#2f7a5b', jadeBg: '#e3f2ea', onRed: '#ffffff',
};
const dark: typeof light = {
  bg: '#16110f', paper: '#211a17', card: '#2b2320', ink: '#f6ece3', soft: '#bcaaa0', line: '#3a302b',
  red: '#e0505a', red2: '#b8323c', redBg: '#3a2020', gold: '#e2ac4a', goldBg: '#3a2f1c',
  jade: '#5fbf93', jadeBg: '#1d3328', onRed: '#ffffff',
};

export type Colors = typeof light;

export function useTheme() {
  const scheme = useColorScheme();
  const fontScale = useApp((s) => s.settings.fontScale);
  const c = scheme === 'dark' ? dark : light;
  return { c, dark: scheme === 'dark', hz: (size: number) => Math.round(size * fontScale) };
}

export const radius = { s: 14, m: 20, l: 28 };
export const space = (n: number) => n * 4;

// Themenfelder für Vokabeln. Die Zuordnung der Wörter steht von Hand in tools/themes/hsk1.txt … hsk6.txt
// (siehe tools/themes/manual.mjs). Früher lief sie über Schlagwörter in den englischen Bedeutungen. Das ordnete
// vieldeutige Zeichen falsch ein (的 unter „Zeit“, 是 unter „Orte“), darum gibt es sie nicht mehr.
export const THEMES = [
  { id: 'familie', label: 'Familie & Menschen', icon: '人' },
  { id: 'essen', label: 'Essen & Trinken', icon: '饭' },
  { id: 'zeit', label: 'Zeit & Datum', icon: '时' },
  { id: 'zahlen', label: 'Zahlen & Mengen', icon: '数' },
  { id: 'orte', label: 'Orte & Reisen', icon: '路' },
  { id: 'verkehr', label: 'Wege & Verkehr', icon: '车' },
  { id: 'wohnen', label: 'Wohnen & Alltag', icon: '家' },
  { id: 'arbeit', label: 'Schule & Arbeit', icon: '学' },
  { id: 'koerper', label: 'Körper & Gesundheit', icon: '身' },
  { id: 'natur', label: 'Natur & Wetter', icon: '天' },
  { id: 'gefuehle', label: 'Gefühle & Charakter', icon: '心' },
  { id: 'einkaufen', label: 'Einkaufen & Geld', icon: '钱' },
  { id: 'freizeit', label: 'Freizeit & Hobbys', icon: '玩' },
  { id: 'sprache', label: 'Sprechen & Sprache', icon: '说' },
];
export const GRAMMAR = { id: 'grammatik', label: 'Kleine Wörter & Grammatik', icon: '的' };
export const OTHER = { id: 'sonstiges', label: 'Weitere Wörter', icon: '字' };

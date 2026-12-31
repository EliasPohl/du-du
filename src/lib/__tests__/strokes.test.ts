import { beforeEach, expect, it, vi } from 'vitest';

// Die App im Kleinen: Die Datei mit den Strichen steckt in ihr, Android legt vor dem Lesen eine Kopie an.
const FILE = vi.hoisted(() => JSON.stringify({ 十: [['M0 0'], [[1, 2, 3, 4]]] }));
const phone = vi.hoisted(() => ({ os: 'android', full: false, direct: 0 }));
vi.mock('../stroke-files', () => ({ STROKE_FILES: Array.from({ length: 32 }, (_, i) => i) }));
vi.mock('react-native', () => ({ Platform: { get OS() { return phone.os; } } }));
vi.mock('expo-asset', () => ({
  Asset: { fromModule: () => ({ uri: 'assets_striche', localUri: 'file:///zwischen/striche', downloadAsync: async () => { if (phone.full) throw new Error('kein Platz'); } }) },
}));
vi.mock('expo-file-system', () => ({ File: class { async text() { return FILE; } } }));
vi.mock('expo-file-system/legacy', () => ({ readAsStringAsync: async (uri: string) => { phone.direct++; return uri === 'assets_striche' ? FILE : ''; } }));

const SHI = { strokes: ['M0 0'], medians: [[[1, 2], [3, 4]]] };
const load = async () => (await import('../strokes')).loadStrokes('十');
beforeEach(() => { vi.resetModules(); Object.assign(phone, { os: 'android', full: false, direct: 0 }); });

it('liest die Strichfolge am Handy aus der Kopie, die Android anlegt', async () => {
  expect(await load()).toEqual(SHI);
  expect(phone.direct).toBe(0);
});

it('liest sie auf einem vollen Android-Handy direkt aus der App', async () => {
  phone.full = true;
  expect(await load()).toEqual(SHI);
  expect(phone.direct).toBe(1);
});

it('meldet den Fehler auf dem iPhone, dort gibt es keinen zweiten Weg', async () => {
  Object.assign(phone, { os: 'ios', full: true });
  await expect(load()).rejects.toThrow('kein Platz');
});

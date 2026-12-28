import { expect, it, vi } from 'vitest';
import { RECORDING_FILE, tidyRecordings } from '../mic-recorder';

const cache = vi.hoisted(() => ({ list: vi.fn() }));
vi.mock('expo-file-system', () => ({ Paths: { cache } }));
const file = (name: string) => ({ name, delete: vi.fn() });

it('löscht alte Aufnahmen aus dem Zwischenspeicher, sonst nichts', () => {
  const old = file('recording_1766900000000.wav'), keep = [file(RECORDING_FILE), file('bild.png'), file('recording_neu.wav')];
  cache.list.mockReturnValue([keep[0], old, keep[1], keep[2]]);
  tidyRecordings();
  expect(old.delete).toHaveBeenCalledOnce();
  for (const f of keep) expect(f.delete).not.toHaveBeenCalled();
});

it('stört nicht, wenn der Zwischenspeicher nicht lesbar ist', () => {
  cache.list.mockImplementation(() => { throw new Error('gesperrt'); });
  expect(tidyRecordings).not.toThrow();
});

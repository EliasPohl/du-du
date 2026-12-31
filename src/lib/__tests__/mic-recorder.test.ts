import { expect, it, vi } from 'vitest';
import { RECORDING_FILE, roomToRecord, tidyRecordings } from '../mic-recorder';

const { cache, probe } = vi.hoisted(() => ({ cache: { list: vi.fn() }, probe: { writeSync: vi.fn(), delete: vi.fn() } }));
vi.mock('expo-file-system', () => ({ Paths: { cache }, File: class { writeSync = probe.writeSync; delete = probe.delete; } }));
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

it('nimmt nur auf, wenn die Aufnahme noch aufs Gerät passt', () => {
  expect(roomToRecord()).toBe(true);
  probe.writeSync.mockImplementation(() => { throw new Error('No space left on device'); });
  probe.delete.mockImplementation(() => { throw new Error('gibt es nicht'); });
  expect(roomToRecord()).toBe(false);
  expect(probe.delete).toHaveBeenCalledTimes(2);
});

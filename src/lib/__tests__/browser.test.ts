// Was nur der Browser anders macht (Issue #213).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AudioPlayer } from 'expo-audio';
import { cue } from '../playback.web';
import { hasRecognizer } from '../recognizer.web';

afterEach(() => { vi.unstubAllGlobals(); });

describe('Springen in einer Aufnahme', () => {
  /** Der Spieler im Browser. `readyState` 0: Er kennt die Datei noch nicht. */
  const fake = (readyState: number) => {
    const media = { readyState, currentTime: 0, onloadedmetadata: null as (() => void) | null };
    return { media, player: { media } as unknown as AudioPlayer };
  };

  it('wartet, bis der Browser die Datei kennt, hält das Abspielen aber nicht auf', async () => {
    const { media, player } = fake(0);
    await cue(player, 12.5);
    expect(media.currentTime).toBe(0);
    media.onloadedmetadata?.();
    expect(media.currentTime).toBe(12.5);
  });

  it('nimmt den letzten Sprung, wenn inzwischen auf etwas anderes getippt wurde', async () => {
    const { media, player } = fake(0);
    await cue(player, 12.5);
    await cue(player, 3);
    media.onloadedmetadata?.();
    expect(media.currentTime).toBe(3);
  });

  it('springt sofort, wenn die Datei schon da ist', async () => {
    const { media, player } = fake(1);
    await cue(player, 7);
    expect(media.currentTime).toBe(7);
    expect(media.onloadedmetadata).toBeNull();
  });
});

it('Spracherkennung: Firefox bietet sie nur an, zuhören kann er nicht', () => {
  expect(hasRecognizer()).toBe(false);
  vi.stubGlobal('SpeechRecognition', class {});
  expect(hasRecognizer()).toBe(false);
  vi.stubGlobal('webkitSpeechRecognition', class {});
  expect(hasRecognizer()).toBe(true);
});

describe('Lernstand behalten', () => {
  const persist = vi.fn(() => Promise.resolve(true));
  const visit = async (userAgent: string, storage: unknown = { persist }) => {
    vi.resetModules();
    vi.stubGlobal('navigator', { userAgent, storage });
    return (await import('../kv.web')).kv;
  };
  beforeEach(() => { persist.mockClear(); vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} }); });

  it('bittet den Browser einmal je Besuch darum, und erst, wenn es etwas zu behalten gibt', async () => {
    const kv = await visit('Mozilla/5.0 Chrome/150.0');
    kv.get('a');
    expect(persist).not.toHaveBeenCalled();
    kv.set('a', '1');
    kv.set('a', '2');
    expect(persist).toHaveBeenCalledOnce();
  });

  it('lässt es in Firefox, dort käme eine Nachfrage', async () => {
    (await visit('Mozilla/5.0 Gecko/20100101 Firefox/162.0')).set('a', '1');
    expect(persist).not.toHaveBeenCalled();
  });

  it('speichert auch, wenn der Browser das nicht kennt oder ablehnt', async () => {
    persist.mockRejectedValueOnce(new Error('nein'));
    for (const storage of [null, {}, { persist }]) expect((await visit('Mozilla/5.0 Version/18.4 Safari/605', storage)).set('a', '1')).toBe(true);
    expect(persist).toHaveBeenCalledOnce();
  });
});

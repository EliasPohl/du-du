import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AudioStatus } from 'expo-audio';

/** Spieler, der sich merkt, was er tun soll. Meldungen kommen aus dem Test. */
const audio = vi.hoisted(() => {
  const listeners = new Set<(s: unknown) => void>();
  const player = {
    play: vi.fn(), pause: vi.fn(), remove: vi.fn(), replace: vi.fn(), isBuffering: false, setPlaybackRate: vi.fn(), seekTo: () => Promise.resolve(), shouldCorrectPitch: false,
    addListener: (_: string, fn: (s: unknown) => void) => { listeners.add(fn); return { remove: () => listeners.delete(fn) }; },
  };
  return { player, listeners, create: vi.fn((..._: unknown[]) => player) };
});
vi.mock('expo-audio', () => ({ createAudioPlayer: audio.create }));
vi.mock('expo-speech', () => ({ speak: () => {}, stop: () => {}, getAvailableVoicesAsync: async () => [] }));
vi.mock('../audio-index', () => ({ SENTENCE_AUDIO: { f: { 'a/0': 5 } }, WORD_SPRITE: {}, WORD_KEYS: '', WORD_MS: {}, WORD_GAP_MS: 250 }));
vi.mock('../audio-slow', () => ({ SLOW_AUDIO: {} }));
vi.mock('../audio-slow-ms', () => ({ SLOW_GAP_MS: 600, SLOW_MS: {}, SLOW_TIMING: {} }));
vi.mock('../audio-timing', () => ({ SENTENCE_TIMING: {} }));
vi.mock('../can-play', () => ({ canPlayRecordings: () => true }));
vi.mock('../store', () => ({ getState: () => ({ settings: { voice: 'f' } }) }));
const { onSoundCut, soundCut, speakSentence, stopSpeaking } = await import('../speech');

const tell = (s: Partial<AudioStatus>) => [...audio.listeners].forEach((fn) => fn({ currentTime: 0, playing: false, didJustFinish: false, ...s }));

describe('Der Ton hört auf, ohne dass die App ihn angehalten hat', () => {
  const cut = vi.fn(), next = vi.fn();
  let off = () => {};
  beforeEach(() => { stopSpeaking(); vi.clearAllMocks(); vi.useFakeTimers(); off = onSoundCut(cut); });
  afterEach(() => { off(); audio.player.isBuffering = false; vi.useRealTimers(); });
  /** Ein Satz läuft und ist bei 1,2 Sekunden. */
  const reading = async () => {
    speakSentence('a', 0, '猫来。', { onDone: next });
    await vi.advanceTimersByTimeAsync(0);
    tell({ currentTime: 1.2, playing: true });
  };

  it('meldet sich nach einer Sekunde, wirft den Spieler weg und liest beim nächsten Mal wieder', async () => {
    await reading();
    tell({ currentTime: 1.3 });
    await vi.advanceTimersByTimeAsync(900);
    expect(cut).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(200);
    expect(cut).toHaveBeenCalledOnce();
    expect(audio.player.remove).toHaveBeenCalledOnce();
    expect(next).not.toHaveBeenCalled();
    audio.create.mockClear();
    await reading();
    expect(audio.create).toHaveBeenCalledOnce();
  });

  it('überhört eine kurze Ansage und das Nachladen', async () => {
    await reading();
    tell({ currentTime: 1.3 });
    await vi.advanceTimersByTimeAsync(500);
    tell({ currentTime: 1.3, playing: true });
    await vi.advanceTimersByTimeAsync(2000);
    audio.player.isBuffering = true;
    tell({ currentTime: 1.4 });
    await vi.advanceTimersByTimeAsync(5000);
    expect(cut).not.toHaveBeenCalled();
  });

  it('verwechselt das Ende der Datei nicht damit', async () => {
    await reading();
    tell({ currentTime: 1.99 });
    tell({ currentTime: 1.99, didJustFinish: true });
    await vi.advanceTimersByTimeAsync(5000);
    expect(next).toHaveBeenCalledOnce();
    expect(cut).not.toHaveBeenCalled();
  });

  it('merkt auch, wenn der Ton gar nicht erst kommt, etwa mitten in einem Anruf', async () => {
    speakSentence('a', 0, '猫来。', { onDone: next });
    await vi.advanceTimersByTimeAsync(2900);
    expect(cut).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(200);
    expect(cut).toHaveBeenCalledOnce();
  });

  it('schweigt beim Verlassen der App sofort und lässt einen Spieler in Ruhe, der gerade nichts tut', async () => {
    await reading();
    soundCut();
    expect(cut).toHaveBeenCalledOnce();
    expect(audio.player.remove).toHaveBeenCalledOnce();
    soundCut();
    expect(audio.player.remove).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(5000);
    expect(next).not.toHaveBeenCalled();
  });
});

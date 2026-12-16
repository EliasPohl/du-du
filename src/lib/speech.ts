import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';

import { SENTENCE_AUDIO, WORD_AUDIO } from './audio-index';
import { canPlayRecordings } from './can-play';
import { getState } from './store';

const LANG = 'zh-CN';
/** Tempo, mit dem die langsame Aufnahme erzeugt wurde (tools/audio/voice.json, slowSpeed). */
const SLOW_RECORDED = 0.7;
let voiceId: string | undefined;
let checked = false;
let player: AudioPlayer | null = null;
let sub: { remove(): void } | null = null;
let doneCb: (() => void) | undefined;

/** Sucht die beste chinesische Stimme des Geräts (bevorzugt „Enhanced“). Nur Rückfall, wenn eine Aufnahme fehlt. */
export async function prepareVoice(): Promise<boolean> {
  if (checked) return !!voiceId;
  checked = true;
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    const zh = voices.filter((v) => v.language?.toLowerCase().replace('_', '-').startsWith('zh-cn'));
    const best = zh.find((v) => v.quality === Speech.VoiceQuality.Enhanced) ?? zh[0];
    voiceId = best?.identifier;
    return zh.length > 0;
  } catch {
    return false;
  }
}

/** Liest beliebigen Text mit der Stimme des Geräts. */
export function speak(text: string, opts: { rate?: number; onDone?: () => void } = {}) {
  stopSpeaking();
  Speech.speak(text, {
    language: LANG,
    voice: voiceId,
    rate: opts.rate ?? 0.9,
    onDone: opts.onDone,
    onError: opts.onDone,
  });
}

function playAsset(src: number, rate: number, onDone?: () => void): boolean {
  if (!canPlayRecordings()) return false;
  try {
    stopSpeaking();
    if (player) player.replace(src);
    else player = createAudioPlayer(src);
    const p = player;
    doneCb = onDone;
    sub = p.addListener('playbackStatusUpdate', (s) => {
      if (!s.didJustFinish) return;
      const cb = doneCb;
      doneCb = undefined;
      sub?.remove();
      sub = null;
      cb?.();
    });
    p.setPlaybackRate(rate, 'high');
    p.seekTo(0);
    p.play();
    return true;
  } catch {
    return false;
  }
}

/** Tempo für die langsame Aufnahme, damit die Einstellung „Sehr / Mittel / Etwas“ weiter wirkt. */
export const slowPlaybackRate = (slowRate: number) => Math.min(1.3, Math.max(0.6, slowRate / SLOW_RECORDED));

/** Liest einen Satz eines Lesetexts: zuerst die mitgelieferte Aufnahme, sonst die Gerätestimme. */
export function speakSentence(
  textId: string,
  index: number,
  plain: string,
  opts: { slow?: boolean; slowRate?: number; onDone?: () => void } = {},
) {
  const slowRate = opts.slowRate ?? 0.7;
  const a = SENTENCE_AUDIO[getState().settings.voice]?.[`${textId}/${index}`];
  if (a && playAsset(opts.slow ? a.s : a.n, opts.slow ? slowPlaybackRate(slowRate) : 1, opts.onDone)) return;
  speak(plain, { rate: opts.slow ? slowRate : 0.95, onDone: opts.onDone });
}

/** Liest ein einzelnes Wort: Aufnahme, wenn das Wort in einem Text vorkommt, sonst die Gerätestimme. */
export function speakWord(hanzi: string, onDone?: () => void) {
  const a = WORD_AUDIO[getState().settings.voice]?.[hanzi];
  if (a !== undefined && playAsset(a, 1, onDone)) return;
  speak(hanzi, { rate: 0.7, onDone });
}


/** Hält jede Wiedergabe an. Rückrufe laufen danach nicht mehr. */
export function stopSpeaking() {
  doneCb = undefined;
  sub?.remove();
  sub = null;
  try {
    player?.pause();
  } catch {
    // Spieler schon freigegeben
  }
  Speech.stop();
}

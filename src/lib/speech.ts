import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';

import { SENTENCE_AUDIO, WORD_AUDIO } from './audio-index';
import { canPlayRecordings } from './can-play';
import { SENTENCE_TIMING } from './audio-timing';
import { parseTiming, wordAt } from './timing';
import { getState } from './store';

const LANG = 'zh-CN';
/** Tempo, mit dem die langsame Aufnahme erzeugt wurde (tools/audio/voice.json, slowSpeed). */
const SLOW_RECORDED = 0.7;
let voiceId: string | undefined;
let checked = false;
let player: AudioPlayer | null = null;
let sub: { remove(): void } | null = null;
let doneCb: (() => void) | undefined;
/** Mitlesen: meldet das gerade gesprochene Wort (Index im Satz) oder null. */
let wordCb: ((i: number | null) => void) | undefined;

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

function playAsset(src: number, rate: number, onDone?: () => void, onTime?: (sec: number) => void): boolean {
  if (!canPlayRecordings()) return false;
  try {
    stopSpeaking();
    if (player) player.replace(src);
    else player = createAudioPlayer(src, { updateInterval: 80 });
    const p = player;
    doneCb = onDone;
    sub = p.addListener('playbackStatusUpdate', (s) => {
      if (!s.didJustFinish) { if (s.playing) onTime?.(s.currentTime); return; }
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
  opts: { slow?: boolean; slowRate?: number; onDone?: () => void; onWord?: (i: number | null) => void } = {},
) {
  const slowRate = opts.slowRate ?? 0.7;
  const voice = getState().settings.voice;
  const key = `${textId}/${index}`;
  const a = SENTENCE_AUDIO[voice]?.[key];
  const timing = SENTENCE_TIMING[voice]?.[key];
  const starts = timing ? parseTiming(opts.slow ? timing.s : timing.n) : [];
  let last: number | null = null;
  const onTime = opts.onWord && starts.length ? (sec: number) => {
    const w = wordAt(starts, sec * 1000);
    if (w !== last) { last = w; wordCb?.(w); }
  } : undefined;
  const done = () => { wordCb?.(null); wordCb = undefined; opts.onDone?.(); };
  if (a && playAsset(opts.slow ? a.s : a.n, opts.slow ? slowPlaybackRate(slowRate) : 1, done, onTime)) {
    wordCb = opts.onWord;
    return;
  }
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
  wordCb?.(null);
  wordCb = undefined;
  sub?.remove();
  sub = null;
  try {
    player?.pause();
  } catch {
    // Spieler schon freigegeben
  }
  Speech.stop();
}

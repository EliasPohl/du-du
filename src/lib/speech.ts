import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';

import { SENTENCE_AUDIO, type VoiceId, WORD_GAP_MS, WORD_KEYS, WORD_MS, WORD_SPRITE } from './audio-index';
import { canPlayRecordings } from './can-play';
import { cue } from './playback';
import { SLOW_AUDIO } from './audio-slow';
import { SLOW_GAP_MS, SLOW_MS, SLOW_TIMING } from './audio-slow-ms';
import { SENTENCE_TIMING } from './audio-timing';
import { parseTiming, SLOW_BASE, slowFileRate, slowPlaybackRate, slowRange, wordAt } from './timing';
import { getState } from './store';

const LANG = 'zh-CN';
let voiceId: string | undefined;
let checked = false;
let player: AudioPlayer | null = null;
/** Quelle, die der Spieler gerade geladen hat: Bei der Wort-Sammeldatei wird nur gesprungen, nicht neu geladen. */
let loaded: number | null = null;
/** Zählt Wiedergaben, damit ein verspäteter Sprung keine abgebrochene Wiedergabe startet. */
let playId = 0;
let sub: { remove(): void } | null = null;
let doneCb: (() => void) | undefined;
/** Mitlesen: meldet das gerade gesprochene Wort (Index im Satz) oder null. */
let wordCb: ((i: number | null) => void) | undefined;

/** Wartet auf den Ton: Steht der Spieler danach noch, hat ihn jemand anders angehalten. */
let wait: ReturnType<typeof setTimeout> | undefined;
/** So lange darf es bis zum ersten Ton dauern. */
const START_MS = 3000;
/** So lange darf er stocken. Bei einer kurzen Ansage oder am Ende der Datei steht er auch, danach geht es aber von selbst weiter. */
const CUT_MS = 1000;
const cutListeners = new Set<() => void>();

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

/**
 * Spielt eine Aufnahme. Mit `range` (ms) nur diesen Ausschnitt: für Wörter aus der Sammeldatei.
 * Das Ende erkennt die Positionsabfrage (alle 80 ms); 250 ms Stille nach jedem Wort fangen das auf.
 */
function playAsset(
  src: number, rate: number, onDone?: () => void, onTime?: (sec: number) => void, range?: [number, number],
): boolean {
  // Ältere Safari-Versionen spielen Ogg Opus nicht: dann liest die Gerätestimme (Prüfung ging in #59 verloren).
  if (!canPlayRecordings()) return false;
  try {
    stopSpeaking();
    if (!player) player = createAudioPlayer(src, { updateInterval: 80 });
    else if (loaded !== src) player.replace(src);
    loaded = src;
    const p = player;
    const id = ++playId;
    doneCb = onDone;
    const finish = () => {
      const cb = doneCb;
      doneCb = undefined;
      clearTimeout(wait);
      sub?.remove();
      sub = null;
      cb?.();
    };
    const watch = (ms: number) => {
      clearTimeout(wait);
      wait = setTimeout(() => { if (id !== playId || p.playing) return; if (p.isBuffering) watch(ms); else soundCut(); }, ms);
    };
    // Erst nach einer Position im Ausschnitt aufs Ende achten: Meldungen von vor dem Sprung zählen nicht.
    let inRange = !range, started = false;
    sub = p.addListener('playbackStatusUpdate', (s) => {
      if (s.playing) { started = true; clearTimeout(wait); } else if (started) watch(CUT_MS);
      if (range) {
        const ms = s.currentTime * 1000;
        if (!inRange && ms >= range[0] - 100 && ms < range[1]) inRange = true;
        if (inRange && s.playing && ms >= range[1]) { p.pause(); finish(); return; }
      }
      if (!s.didJustFinish) { if (s.playing && inRange) onTime?.(s.currentTime); return; }
      finish();
    });
    p.shouldCorrectPitch = true;
    p.setPlaybackRate(rate, 'high');
    const start = range ? range[0] / 1000 : 0;
    const play = () => { if (id !== playId) return; p.play(); if (!started) watch(START_MS); };
    void cue(p, start).then(play, play);
    return true;
  } catch {
    return false;
  }
}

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
  // Zeitmarken sind Positionen in der Datei, sie gelten bei jedem Abspieltempo.
  const starts = timing ? parseTiming(timing) : [];
  let last: number | null = null;
  // `offset`: Anfang des Satzes in der Datei; die Zeitmarken zählen ab Satzanfang.
  const onTimeFor = (marks: (number | null)[], offset: number) => opts.onWord && marks.length ? (sec: number) => {
    const w = wordAt(marks, sec * 1000 - offset);
    if (w !== last) { last = w; wordCb?.(w); }
  } : undefined;
  const done = () => { wordCb?.(null); wordCb = undefined; opts.onDone?.(); };
  // Langsam: eigene langsam gesprochene Datei des Texts, dort nur den Bereich des Satzes, mit eigenen Zeitmarken
  // (ADR 0005, Nachtrag 23.12.). Bei „Mittel“ spielt sie unverändert, sonst nur leicht schneller oder langsamer.
  const slowSrc = opts.slow ? SLOW_AUDIO[voice]?.[textId] : undefined;
  const range = slowSrc ? slowRange(SLOW_MS[voice]?.[textId] ?? '', index, SLOW_GAP_MS) : undefined;
  const slowMarks = parseTiming(SLOW_TIMING[voice]?.[textId]?.split('|')[index] ?? '');
  if (slowSrc && range && playAsset(slowSrc, slowFileRate(slowRate, SLOW_BASE), done, onTimeFor(slowMarks, range[0]), range)) {
    wordCb = opts.onWord;
    return;
  }
  if (a && playAsset(a, opts.slow ? slowPlaybackRate(slowRate) : 1, done, onTimeFor(starts, 0))) {
    wordCb = opts.onWord;
    return;
  }
  speak(plain, { rate: opts.slow ? slowRate : 0.95, onDone: opts.onDone });
}

const wordRanges: Partial<Record<VoiceId, Map<string, [number, number]>>> = {};

/**
 * Start und Ende eines Worts in der Sammeldatei der Stimme, in ms. Wird beim ersten Wort einmal aufgebaut.
 * Mit Pinyin zuerst die Aufnahme zu dieser Lesart (只 zhī statt zhǐ), falls es eine zweite gibt.
 */
export function wordRange(voice: VoiceId, hanzi: string, pinyin?: string): [number, number] | undefined {
  let map = wordRanges[voice];
  if (!map) {
    map = new Map();
    const ms = WORD_MS[voice] ?? [];
    let pos = WORD_GAP_MS;
    WORD_KEYS.split(' ').forEach((w, k) => {
      map!.set(w, [pos, pos + ms[k]]);
      pos += ms[k] + WORD_GAP_MS;
    });
    wordRanges[voice] = map;
  }
  return (pinyin && map.get(`${hanzi}|${pinyin.replace(/ /g, '').toLowerCase()}`)) || map.get(hanzi);
}

/** Liest ein einzelnes Wort: eigene Aufnahme (alle Wörter der Texte und der HSK-Liste), sonst die Gerätestimme. */
export function speakWord(hanzi: string, pinyin?: string) {
  const voice = getState().settings.voice;
  const at = wordRange(voice, hanzi, pinyin);
  if (at && playAsset(WORD_SPRITE[voice], 1, undefined, undefined, at)) return;
  speak(hanzi, { rate: 0.7 });
}

/** Hält jede Wiedergabe an. Rückrufe laufen danach nicht mehr. */
export function stopSpeaking() {
  playId++;
  doneCb = undefined;
  clearTimeout(wait);
  wordCb?.(null);
  wordCb = undefined;
  sub?.remove();
  sub = null;
  try {
    player?.pause();
  } catch {
    // Spieler schon freigegeben
  }
  void Speech.stop();
}

/** Meldet, wenn der Ton aufhört, ohne dass die App ihn angehalten hat (`useSoundCut`). */
export function onSoundCut(cut: () => void): () => void {
  cutListeners.add(cut);
  return () => { cutListeners.delete(cut); };
}

/**
 * Jemand anders hat den Ton angehalten: ein Anruf, Musik aus einer anderen App, abgezogene Kopfhörer. Oder man hat die App verlassen. Dann bleibt
 * es still, bis wieder jemand tippt. Der Spieler kommt dafür weg: expo-audio ließe ihn später von selbst weiterreden, auf dem iPhone auch dann, wenn
 * die App ihn inzwischen angehalten hat.
 */
export function soundCut() {
  const old = sub ? player : null;
  stopSpeaking();
  if (old) {
    player = null;
    loaded = null;
    try { old.remove(); } catch { /* schon weg */ }
  }
  cutListeners.forEach((cut) => cut());
}

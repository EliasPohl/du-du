import * as Speech from 'expo-speech';

const LANG = 'zh-CN';
let voiceId: string | undefined;
let checked = false;

/** Sucht die beste chinesische Stimme des Geräts (bevorzugt „Enhanced“). */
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

export function speak(text: string, opts: { rate?: number; onDone?: () => void } = {}) {
  Speech.stop();
  Speech.speak(text, {
    language: LANG,
    voice: voiceId,
    rate: opts.rate ?? 0.9,
    onDone: opts.onDone,
    onStopped: opts.onDone,
    onError: opts.onDone,
  });
}

export const stopSpeaking = () => Speech.stop();

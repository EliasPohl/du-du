import type { AudioPlayer } from 'expo-audio';

/**
 * Springt erst, wenn der Browser die Datei kennt. Nach einem Sprung davor bliebe WebKit 18.4 unter Linux am Anfang stehen und meldete trotzdem, es spiele
 * (Issue #213). Darauf wartet hier niemand: Auf dem iPhone darf der Ton nur anfangen, solange das Tippen noch gilt.
 */
export const cue = async (player: AudioPlayer, sec: number): Promise<void> => {
  const { media } = player as unknown as { media: HTMLMediaElement };
  const jump = () => { media.currentTime = sec; };
  // Als Eigenschaft: So ersetzt ein neuer Sprung den, der noch wartet.
  if (media.readyState > 0) jump(); else media.onloadedmetadata = jump;
};

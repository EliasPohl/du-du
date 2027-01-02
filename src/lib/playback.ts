import type { AudioPlayer } from 'expo-audio';

/** Stellt den Spieler an eine Stelle der Datei. Im Browser braucht das mehr Geduld (playback.web.ts). */
export const cue = (player: AudioPlayer, sec: number): Promise<void> => player.seekTo(sec);

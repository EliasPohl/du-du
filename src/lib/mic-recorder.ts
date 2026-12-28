// Eigene Aufnahme zum Anhören. In der App liefert sie die Spracherkennung selbst (recordingOptions), hier wird nur aufgeräumt.
import { Paths } from 'expo-file-system';

/** Immer derselbe Name: Jeder Versuch überschreibt den vorigen, sonst sammeln sich die Aufnahmen im Zwischenspeicher. */
export const RECORDING_FILE = 'nachsprechen.wav';
export const canHearMyself = () => true;
export async function startRecording(): Promise<void> {}
export async function stopRecording(): Promise<string | null> { return null; }
export function discardRecording(): void {}

/** Löscht alte Aufnahmen: Bis zum 28.12.2026 bekam jeder Versuch eine eigene Datei, und keine wurde je gelöscht. */
export function tidyRecordings(): void {
  try {
    for (const f of Paths.cache.list()) if (/^recording_\d+\.wav$/.test(f.name)) f.delete();
  } catch { /* Aufräumen darf das Üben nie stören. */ }
}

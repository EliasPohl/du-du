// Eigene Aufnahme zum Anhören. In der App liefert sie die Spracherkennung selbst (recordingOptions), hier ist nichts zu tun.
export const canHearMyself = () => true;
export async function startRecording(): Promise<void> {}
export async function stopRecording(): Promise<string | null> { return null; }
export function discardRecording(): void {}

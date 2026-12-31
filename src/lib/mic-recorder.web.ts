// Im Browser gibt die Spracherkennung keine Aufnahme heraus. Darum nimmt MediaRecorder nebenher auf, nur für „Mich anhören“.
// Die Aufnahme bleibt im Speicher des Browsers und verschwindet mit der nächsten.
// Nur Chrome, Edge und Co. am Rechner: Auf Handys und in Safari stören sich Aufnahme und Erkennung gegenseitig (Vermutung).
/** Nur die App legt eine Datei an (mic-recorder.ts), im Browser gibt es nichts aufzuräumen. */
export const RECORDING_FILE = '';
export function tidyRecordings(): void {}
export const roomToRecord = () => true;

let recorder: MediaRecorder | null = null;
let url: string | null = null;
/** Zählt Starts, damit eine verspätete Mikrofon-Freigabe keine alte Aufnahme beginnt. */
let run = 0;

export function canHearMyself(): boolean {
  return typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia
    && /Chrome\//.test(navigator.userAgent) && !/Android|Mobile/.test(navigator.userAgent);
}

const release = (r: MediaRecorder) => r.stream.getTracks().forEach((t) => t.stop());

/** Beginnt die Aufnahme. Klappt sie nicht, geht das Nachsprechen trotzdem; Fehler am Mikrofon meldet die Erkennung. */
export async function startRecording(): Promise<void> {
  discardRecording();
  if (!canHearMyself()) return;
  const mine = ++run;
  let stream: MediaStream | null = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (mine !== run) { stream.getTracks().forEach((t) => t.stop()); return; }
    const r = new MediaRecorder(stream);
    r.start();
    recorder = r;
  } catch {
    stream?.getTracks().forEach((t) => t.stop());
  }
}

/** Beendet die Aufnahme und liefert ihre Adresse. */
export function stopRecording(): Promise<string | null> {
  run++;
  const r = recorder;
  recorder = null;
  if (!r || r.state === 'inactive') return Promise.resolve(null);
  return new Promise((resolve) => {
    const parts: Blob[] = [];
    r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    r.onstop = () => {
      release(r);
      if (url) URL.revokeObjectURL(url);
      url = parts.length ? URL.createObjectURL(new Blob(parts, { type: r.mimeType })) : null;
      resolve(url);
    };
    r.stop();
  });
}

/** Verwirft eine laufende Aufnahme und gibt das Mikrofon frei. */
export function discardRecording(): void {
  run++;
  const r = recorder;
  recorder = null;
  if (!r) return;
  if (r.state !== 'inactive') r.stop();
  release(r);
}

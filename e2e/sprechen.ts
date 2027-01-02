// Spracherkennung für die Tests zum Nachsprechen.
import type { Page } from '@playwright/test';

/** Spracherkennung zum Fernsteuern: __say(text) liefert ein Zwischenergebnis, __end() beendet. Nach abort() kommt wie auf Android nur noch „end“. */
export const fakeSpeech = (page: Page) => page.addInitScript(() => {
  const w = window as unknown as Record<string, unknown>;
  class Fake extends EventTarget {
    [k: string]: unknown;
    fire(type: string, data: object = {}) {
      const e = Object.assign(new Event(type), data);
      this.dispatchEvent(e);
      (this[`on${type}`] as ((x: Event) => void) | undefined)?.(e);
    }
    start() { w.__rec = this; this.over = false; setTimeout(() => this.fire('start'), 0); }
    stop() { setTimeout(() => this.fire('end'), 0); }
    abort() { this.over = true; setTimeout(() => this.fire('end'), 50); }
  }
  w.webkitSpeechRecognition = Fake; w.SpeechRecognition = Fake;
  w.__say = (t: string) => {
    const r = Object.assign([{ transcript: t, confidence: 1 }], { isFinal: true });
    if (!(w.__rec as Fake).over) (w.__rec as Fake).fire('result', { results: [r], resultIndex: 0 });
  };
  w.__end = () => (w.__rec as Fake).fire('end');
  navigator.mediaDevices.getUserMedia = async () => new MediaStream();
});
export const say = (page: Page, t: string) => page.evaluate((x) => (window as unknown as { __say(s: string): void }).__say(x), t);

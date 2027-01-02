import { beforeEach, describe, expect, it, vi } from 'vitest';

// Der Speicher überlebt einen Neustart der App (vi.resetModules). `readable`, `room`: Lässt er sich gerade lesen, ist noch Platz? `other`: Ein
// anderes Fenster hat etwas gespeichert.
const disk = vi.hoisted(() => ({ data: new Map<string, string>(), readable: true, room: true, other: () => {} }));
vi.mock('../kv', () => ({ kv: {
  get: (k: string) => (disk.readable ? disk.data.get(k) ?? null : undefined),
  set: (k: string, v: string) => { if (!disk.room) return false; disk.data.set(k, v); return true; },
  watch: (_k: string, changed: () => void) => { disk.other = changed; },
} }));

const KEY = 'dudu.state.v1';
/** Startet die App neu. */
async function start() {
  vi.resetModules();
  return import('../store');
}
const saved = () => JSON.parse(disk.data.get(KEY) ?? 'null') as { settings: { level: number | null }; progress: { readTexts: string[] }; cards: object } | null;
const card = (hanzi: string, due: unknown = '2027-01-05T09:00:00.000Z') => ({ hanzi, card: { due, stability: 5, difficulty: 5, elapsed_days: 1, scheduled_days: 3, learning_steps: 0, reps: 3, lapses: 0, state: 2 } });
/** Ein Lernstand, wie er nach ein paar Wochen da ist. */
const old = { settings: { level: 3 }, progress: { readTexts: ['h1-wang-jia'], streak: 9 }, cards: { 猫: card('猫') }, starred: ['猫'] };

describe('Lernstand speichern', () => {
  beforeEach(() => { disk.data.clear(); disk.readable = disk.room = true; });

  it('behält den Lernstand über einen Neustart', async () => {
    let app = await start();
    expect(app.getState().settings.level).toBeNull();
    app.actions.updateSettings({ level: 2 });
    app.actions.finishText('h1-wang-jia', ['猫']);
    app = await start();
    expect(app.getState().settings.level).toBe(2);
    expect(app.getState().cards['猫'].card.due).toBeInstanceOf(Date);
  });

  it('läuft ohne freien Platz weiter und speichert alles nach, sobald wieder welcher da ist', async () => {
    disk.data.set(KEY, JSON.stringify(old));
    const app = await start();
    disk.room = false;
    app.actions.finishText('h1-ta-shi-shei');
    expect(app.getState().progress.readTexts).toEqual(['h1-wang-jia', 'h1-ta-shi-shei']);
    expect(saved()!.progress.readTexts).toEqual(['h1-wang-jia']);
    disk.room = true;
    app.actions.updateSettings({ voice: 'm' });
    expect(saved()!.progress.readTexts).toEqual(['h1-wang-jia', 'h1-ta-shi-shei']);
  });

  it('schreibt nichts über einen Lernstand, den es nicht lesen konnte, und nimmt ihn wieder, sobald es geht', async () => {
    disk.data.set(KEY, JSON.stringify(old));
    disk.readable = false;
    const app = await start();
    app.actions.updateSettings({ level: 1 });
    expect(app.getState().settings.level).toBe(1);
    expect(saved()!.settings.level).toBe(3);
    disk.readable = true;
    app.actions.updateSettings({ tourSeen: true });
    expect(app.getState()).toMatchObject({ settings: { level: 3 }, progress: { streak: 9 }, starred: ['猫'] });
    app.actions.updateSettings({ level: 4 });
    expect(saved()).toMatchObject({ settings: { level: 4 }, progress: { readTexts: ['h1-wang-jia'] } });
  });

  it('speichert nach jeder Änderung genau den Stand, mit dem die App läuft', async () => {
    const app = await start(), { actions } = app;
    for (const change of [
      () => actions.updateSettings({ level: 2 }),
      () => actions.finishText('h1-wang-jia', ['猫', '狗', '"\\']),
      () => actions.reviewWord('猫', true),
      () => actions.reviewWord('狗', false),
      () => actions.toggleStar('水'),
      () => actions.toggleStar('猫'),
      () => actions.toggleStar('水'),
      () => actions.recordSpeech('h1-wang-jia:0', 88),
      () => actions.recordWriting('猫'),
      () => actions.reset(),
    ]) {
      change();
      expect(saved(), String(change)).toEqual(JSON.parse(JSON.stringify(app.getState())));
    }
  });

  it('schreibt beim Speichern nur die geänderte Karte um: Nach Jahren sind es Tausende', async () => {
    const app = await start(), words = Array.from({ length: 300 }, (_, i) => `字${i}`);
    app.actions.finishText('h1-wang-jia', words);
    const dates = vi.spyOn(Date.prototype, 'toJSON');
    app.actions.reviewWord('字7', true);
    expect(dates.mock.calls.length).toBeLessThanOrEqual(2); // fällig am, zuletzt am
    dates.mockRestore();
    expect(Object.keys(saved()!.cards)).toHaveLength(300);
  });

  it('löscht auch einen Lernstand, der sich beim Start nicht lesen ließ', async () => {
    disk.data.set(KEY, JSON.stringify(old));
    disk.readable = false;
    const { actions, getState } = await start();
    disk.readable = true;
    actions.reset();
    expect(getState().progress.readTexts).toEqual([]);
    expect(saved()).toMatchObject({ settings: { level: null }, progress: { readTexts: [] }, cards: {} });
  });

  it('nimmt, was ein anderes Fenster gespeichert hat, und überschreibt es nicht', async () => {
    disk.data.set(KEY, JSON.stringify(old));
    const app = await start();
    const both = ['h1-wang-jia', 'h1-ta-shi-shei'];
    disk.data.set(KEY, JSON.stringify({ ...old, progress: { ...old.progress, readTexts: both } }));
    disk.other();
    expect(app.getState().progress.readTexts).toEqual(both);
    app.actions.updateSettings({ voice: 'm' });
    expect(saved()!.progress.readTexts).toEqual(both);
    // Die Daten der Seite im Browser gelöscht: Was dieses Fenster noch weiß, bleibt.
    disk.data.clear();
    disk.other();
    app.actions.updateSettings({ voice: 'f' });
    expect(saved()!.progress.readTexts).toEqual(both);
  });

  it('verliert wegen einer kaputten Karte nicht den ganzen Lernstand', async () => {
    disk.data.set(KEY, JSON.stringify({ ...old, cards: { 猫: card('猫'), 狗: null, 鱼: {}, 鸟: card('鸟', 'kein Datum') } }));
    const { getState } = await start();
    expect(Object.keys(getState().cards)).toEqual(['猫']);
    expect(getState().progress.streak).toBe(9);
  });

  it('hebt auf, was sich nicht entziffern lässt, bevor ein neuer Stand an seine Stelle tritt', async () => {
    for (const wrong of ['{"settings":{"level":3', 'null']) {
      disk.data.set(KEY, wrong);
      const { actions, getState } = await start();
      expect(getState().settings.level).toBeNull();
      actions.updateSettings({ level: 1 });
      expect(saved()!.settings.level).toBe(1);
      expect([...disk.data.values()]).toContain(wrong);
      actions.reset();
      expect([...disk.data.values()]).not.toContain(wrong);
    }
  });
});

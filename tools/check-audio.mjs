// Prüft ohne Sprachmodell, ob jede Aufnahme zum aktuellen Text passt.
// Gleiche Regeln wie tools/audio/make-audio.py: Hash aus Version, Format, Stimme, Tempo und Wörtern mit Pinyin.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

const conf = JSON.parse(readFileSync('tools/audio/voice.json', 'utf8'));
const { texts } = JSON.parse(readFileSync('assets/data/texts.json', 'utf8'));
const index = existsSync('src/lib/audio-index.ts') ? readFileSync('src/lib/audio-index.ts', 'utf8') : '';

const problems = [];
let count = 0;
for (const v of conf.voices) {
  const mpath = `assets/audio/${v.id}/manifest.json`;
  const manifest = existsSync(mpath) ? JSON.parse(readFileSync(mpath, 'utf8')) : { items: {} };
  const hash = (words, speed) =>
    createHash('sha1')
      .update(JSON.stringify([conf.version, conf.codec, conf.bitrate, v.sid, speed, words]))
      .digest('hex');
  const want = new Map();
  const seen = new Set();
  for (const t of texts) {
    t.sentences.forEach((s, i) => {
      const words = s.words.map((w) => [w.w, w.p ?? '']);
      want.set(`${t.id}/${i}/n`, hash(words, conf.speed));
      want.set(`${t.id}/${i}/s`, hash(words, conf.slowSpeed));
      for (const w of s.words) {
        if (w.p && !seen.has(w.w)) {
          seen.add(w.w);
          want.set(`w/${w.w}`, hash([[w.w, w.p]], conf.wordSpeed));
        }
      }
    });
  }
  for (const [key, h] of want) {
    const it = manifest.items[key];
    if (!it) problems.push(`${v.id} fehlt: ${key}`);
    else if (it.hash !== h) problems.push(`${v.id} veraltet: ${key}`);
    else if (!existsSync(`assets/audio/${v.id}/${it.file}`)) problems.push(`${v.id} Datei fehlt: ${it.file}`);
    else if (!index.includes(`assets/audio/${v.id}/${it.file}'`)) problems.push(`${v.id} nicht in audio-index.ts: ${it.file}`);
  }
  for (const key of Object.keys(manifest.items)) if (!want.has(key)) problems.push(`${v.id} übrig: ${key}`);
  // Mitlesen: Zeitmarken müssen zur aktuellen Aufnahme passen (tools/audio/make-timing.py).
  const tpath = `assets/audio/${v.id}/timing.json`;
  const timing = existsSync(tpath) ? JSON.parse(readFileSync(tpath, 'utf8')) : {};
  for (const [key, it] of Object.entries(manifest.items)) {
    if (!/\/\d+\/[ns]$/.test(key)) continue;
    if (timing[key]?.hash !== it.hash) problems.push(`${v.id} Zeitmarken fehlen oder veraltet: ${key} (python3 tools/audio/make-timing.py)`);
  }
  count += want.size;
}

if (problems.length) {
  console.error(`Aufnahmen passen nicht zum Text (${problems.length}):\n  ` + problems.slice(0, 20).join('\n  '));
  console.error('Neu erzeugen: tools/audio/fetch-models.sh && python3 tools/audio/make-audio.py');
  process.exit(1);
}
console.log(`Aufnahmen: ${count} aktuell (${conf.voices.map((v) => v.label).join(', ')}).`);

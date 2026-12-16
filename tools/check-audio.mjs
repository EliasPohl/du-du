// Prüft ohne Sprachmodell, ob jede Aufnahme zum aktuellen Text passt.
// Gleiche Regeln wie tools/audio/make-audio.py: Hash aus Version, Stimme, Tempo und Wörtern mit Pinyin.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

const conf = JSON.parse(readFileSync('tools/audio/voice.json', 'utf8'));
const { texts } = JSON.parse(readFileSync('assets/data/texts.json', 'utf8'));
const manifest = existsSync('assets/audio/manifest.json') ? JSON.parse(readFileSync('assets/audio/manifest.json', 'utf8')) : { items: {} };

const hash = (words, speed) =>
  createHash('sha1').update(JSON.stringify([conf.version, conf.voice, speed, words])).digest('hex');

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

const problems = [];
for (const [key, h] of want) {
  const it = manifest.items[key];
  if (!it) problems.push(`fehlt: ${key}`);
  else if (it.hash !== h) problems.push(`veraltet: ${key}`);
  else if (!existsSync(`assets/audio/${it.file}`)) problems.push(`Datei fehlt: ${it.file}`);
}
for (const key of Object.keys(manifest.items)) if (!want.has(key)) problems.push(`übrig: ${key}`);

const index = existsSync('src/lib/audio-index.ts') ? readFileSync('src/lib/audio-index.ts', 'utf8') : '';
for (const it of Object.values(manifest.items)) if (!index.includes(`assets/audio/${it.file}'`)) problems.push(`nicht in audio-index.ts: ${it.file}`);

if (problems.length) {
  console.error(`Aufnahmen passen nicht zum Text (${problems.length}):\n  ` + problems.slice(0, 20).join('\n  '));
  console.error('Neu erzeugen: tools/audio/fetch-models.sh && python3 tools/audio/make-audio.py');
  process.exit(1);
}
console.log(`Aufnahmen: ${want.size} aktuell.`);

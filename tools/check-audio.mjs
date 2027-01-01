// Prüft ohne Sprachmodell, ob jede Aufnahme zum aktuellen Text passt.
// Gleiche Regeln wie tools/audio/make-audio.py: Hash aus Version, Format, Stimme, Tempo und Wörtern mit Pinyin.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

const SLOW_GAP_MS = 600; // Stille zwischen zwei langsamen Sätzen, wie GAP_MS in tools/audio/make-slow.py
const conf = JSON.parse(readFileSync('tools/audio/voice.json', 'utf8'));
const { texts } = JSON.parse(readFileSync('assets/data/texts.json', 'utf8'));
// Wörter mit Aufnahme: Texte und ganze HSK-Liste, geschrieben von tools/build-texts.mjs.
const wordList = JSON.parse(readFileSync('tools/audio/words.json', 'utf8'));
const index = existsSync('src/lib/audio-index.ts') ? readFileSync('src/lib/audio-index.ts', 'utf8') : '';

const problems = [];
let count = 0;
for (const v of conf.voices) {
  const mpath = `assets/audio/${v.id}/manifest.json`;
  const manifest = existsSync(mpath) ? JSON.parse(readFileSync(mpath, 'utf8')) : { items: {} };
  const hash = (words, speed, bitrate, codec) =>
    createHash('sha1')
      .update(JSON.stringify([conf.version, codec, bitrate, v.sid, speed, words]))
      .digest('hex');
  const want = new Map();
  for (const t of texts) {
    t.sentences.forEach((s, i) => {
      const words = s.words.map((w) => [w.w, w.p ?? '']);
      want.set(`${t.id}/${i}/n`, hash(words, conf.speed, conf.bitrate, conf.codec));
    });
  }
  for (const [w, p] of wordList) want.set(`w/${w}`, hash([...conf.wordWithin[0], [w.split('|')[0], p], ...conf.wordWithin[1]], conf.wordSpeed, conf.wordBitrate, conf.wordCodec));
  for (const [key, h] of want) {
    const it = manifest.items[key];
    if (!it) problems.push(`${v.id} fehlt: ${key}`);
    else if (it.hash !== h) problems.push(`${v.id} veraltet: ${key}`);
    else if (!existsSync(`assets/audio/${v.id}/${it.file}`)) problems.push(`${v.id} Datei fehlt: ${it.file}`);
    else if (!key.startsWith('w/') && !index.includes(`assets/audio/${v.id}/${it.file}'`)) problems.push(`${v.id} nicht in audio-index.ts: ${it.file}`);
  }
  // Wörter: eine Sammeldatei je Stimme (make-audio.py, build_sprite). Schlüssel wie dort berechnet.
  const words = [...want.keys()].filter((k) => k.startsWith('w/')).map((k) => [k.slice(2), want.get(k)]);
  const spriteKey = createHash('sha1').update(JSON.stringify([conf.wordBitrate, 250, words])).digest('hex');
  const spath = `assets/audio/${v.id}/sprite.json`;
  const sprite = existsSync(spath) ? JSON.parse(readFileSync(spath, 'utf8')) : null;
  if (sprite?.key !== spriteKey || !existsSync(`assets/audio/${v.id}/words.ogg`)) problems.push(`${v.id} Wort-Sammeldatei veraltet (make-audio.py)`);
  else {
    if (!index.includes(`assets/audio/${v.id}/words.ogg'`)) problems.push(`${v.id} words.ogg nicht in audio-index.ts`);
    const keys = words.map(([w]) => w).join(' ');
    const ms = words.map(([w]) => sprite.at[w][1] - sprite.at[w][0]).join(',');
    if (!index.includes(`WORD_KEYS = '${keys}';`) || !index.includes(`  ${v.id}: [${ms}],`)) problems.push(`${v.id} Wort-Zeiten in audio-index.ts veraltet`);
  }
  for (const key of Object.keys(manifest.items)) if (!want.has(key)) problems.push(`${v.id} übrig: ${key}`);
  // Mitlesen: Zeitmarken müssen zur aktuellen Aufnahme passen (tools/audio/make-timing.py).
  const tpath = `assets/audio/${v.id}/timing.json`;
  const timing = existsSync(tpath) ? JSON.parse(readFileSync(tpath, 'utf8')) : {};
  for (const [key, it] of Object.entries(manifest.items)) {
    if (!/\/\d+\/n$/.test(key)) continue;
    if (timing[key]?.hash !== it.hash) problems.push(`${v.id} Zeitmarken fehlen oder veraltet: ${key} (python3 tools/audio/make-timing.py)`);
  }
  // Langsam: je Text eine Datei, Kokoro spricht selbst langsam (tools/audio/make-slow.py). Schlüssel wie dort berechnet.
  const slowPath = `assets/audio/${v.id}/slow.json`;
  const slow = existsSync(slowPath) ? JSON.parse(readFileSync(slowPath, 'utf8')) : {};
  const slowIndex = ['src/lib/audio-slow.ts', 'src/lib/audio-slow-ms.ts'].map((f) => (existsSync(f) ? readFileSync(f, 'utf8') : '')).join('\n');
  for (const t of texts) {
    const words = t.sentences.map((s) => s.words.map((w) => [w.w, w.p ?? '']));
    const key = createHash('sha1')
      .update(JSON.stringify([conf.version, conf.codec, conf.slowSpeed, conf.slowRamp, conf.slowBitrate, SLOW_GAP_MS, v.sid, t.id, words]))
      .digest('hex');
    const e = slow[t.id];
    if (e?.key !== key || e.ms.length !== t.sentences.length || e.t?.length !== t.sentences.length || !existsSync(`assets/audio/${v.id}/l/${t.id}.ogg`)) {
      problems.push(`${v.id} langsame Aufnahme fehlt oder veraltet: ${t.id} (python3 tools/audio/make-slow.py)`);
    } else if (!slowIndex.includes(`assets/audio/${v.id}/l/${t.id}.ogg'`) || !slowIndex.includes(`'${t.id}': '${e.ms.join(',')}'`) || !slowIndex.includes(`'${t.id}': '${e.t.join('|')}'`)) {
      problems.push(`${v.id} langsame Aufnahme nicht in audio-slow.ts oder audio-slow-ms.ts: ${t.id}`);
    }
    count++;
  }
  count += want.size;
}

if (problems.length) {
  console.error(`Aufnahmen passen nicht zum Text (${problems.length}):\n  ` + problems.slice(0, 20).join('\n  '));
  console.error('Neu erzeugen: tools/audio/fetch-models.sh && python3 tools/audio/make-audio.py');
  process.exit(1);
}
console.log(`Aufnahmen: ${count} aktuell (${conf.voices.map((v) => v.label).join(', ')}).`);

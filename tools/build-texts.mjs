// Baut assets/data/texts.json aus tools/texts-src/*.json.
// - Pinyin pro Wort mit Ton-Sandhi (一, 不, 3.+3. Ton) über pinyin-pro
// - Mehrdeutige Zeichen bekommen im Quelltext die Lesung direkt: "种|zhòng", "长|zhǎng"
// - Kulturwörter außerhalb der HSK-Liste stehen im Feld glossary mit deutscher Bedeutung
// - Prüft, wie viele Wörter eines Textes aus der HSK-Liste bis zu seiner Stufe stammen
// Aufruf: node tools/build-texts.mjs   (bricht mit Fehler ab, wenn ein Text unter MIN_COVERAGE liegt)
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pinyin } from 'pinyin-pro';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const MIN_COVERAGE = 0.9;
const PUNCT = /^[，。！？：；、“”‘’（）《》…—,.!?:;"'()\s]+$/;

const vocab = JSON.parse(readFileSync(join(root, 'assets/data/vocab.json'), 'utf8'));
const levelOf = new Map();
const pinyinOf = new Map();
for (const [h, py, , l] of vocab.words) {
  if (!levelOf.has(h)) levelOf.set(h, l);
  if (!pinyinOf.has(h)) pinyinOf.set(h, py);
}

/**
 * Pinyin eines Worts im Satz. Wörterbuch-Pinyin für bekannte mehrsilbige Wörter (richtige neutrale Töne),
 * sonst pinyin-pro je Wort. Sandhi von 一 und 不 über Wortgrenzen mit dem nächsten Wort,
 * Strukturpartikeln 得 und 地 neutral.
 */
const PARTICLES = { 的: 'de', 得: 'de', 地: 'de', 了: 'le', 着: 'zhe', 过: 'guo', 吗: 'ma', 呢: 'ne', 吧: 'ba', 啊: 'a' };

export function wordPinyin(w, next) {
  if (PARTICLES[w]) return PARTICLES[w];
  if ((w === '一' || w === '不') && next && !PUNCT.test(next)) {
    return pinyin(w + next, { type: 'array', toneSandhi: true })[0];
  }
  const dict = pinyinOf.get(w);
  if (w.length > 1 && dict && dict.split(' ').length === w.length) {
    // 一/不 im Wort: Wörterbuch nur, wenn es dort tonlos ist (舍不得 shě bu de); sonst gilt der Tonwechsel.
    const syl = dict.split(' ');
    const sandhi = [...w].some((ch, i) => (ch === '一' || ch === '不') && !/^(yi|bu)$/.test(syl[i]));
    if (!sandhi) return dict;
  }
  return pinyin(w, { type: 'array', toneSandhi: true }).join(' ');
}

/**
 * Pinyin eines Worts, das allein gesprochen wird (Wortliste). Einzelne Zeichen nach dem Wörterbuch,
 * weil pinyin-pro ohne Zusammenhang bei Mehrfachlesungen rät. Erhua (Wörterbuch „…r5“) als eigene Silbe r.
 */
export function isolatedPinyin(w, dict) {
  if (w.length === 1) return PARTICLES[w] && dict.endsWith('5') ? PARTICLES[w] : dict.replace(/5$/, '');
  if (w.endsWith('儿') && /r5$/.test(dict)) return [...wordPinyin(w.slice(0, -1)).split(' '), 'r'].join(' ');
  return wordPinyin(w);
}

// Zahlen, Uhrzeiten und Zusammensetzungen aus bekannten Teilen zählen als bekannt.
function knownAt(word, level, names) {
  if (names.includes(word)) return true;
  const l = levelOf.get(word);
  if (l !== undefined) return l <= level;
  // Zusammensetzung aus bekannten Einzelwörtern (z. B. 星期一 = 星期 + 一)
  for (let i = 1; i < word.length; i++) {
    const a = word.slice(0, i), b = word.slice(i);
    if (knownAt(a, level, names) && knownAt(b, level, names)) return true;
  }
  return false;
}

// Bedeutungen für Wörter außerhalb der HSK-Liste (tools/gloss-extra.txt). „~“ = durchsichtig aus bekannten Teilen.
const extraGloss = new Map();
for (const line of readFileSync(join(root, 'tools/gloss-extra.txt'), 'utf8').split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue;
  const m = /^(~?)(\S+) = (.+)$/.exec(line);
  if (!m) throw new Error(`gloss-extra.txt: Zeile nicht lesbar: ${line}`);
  extraGloss.set(m[2], { easy: !!m[1], de: m[3].trim() });
}
/** Niedrigste Stufe, auf der alle Teile eines durchsichtigen Worts bekannt sind; sonst null. */
function partsLevel(w) {
  if (!extraGloss.get(w)?.easy) return null;
  for (let l = 1; l <= 6; l++) if (knownAt(w, l, [])) return l;
  return null;
}
/** Wörter der Texte, die nicht in der HSK-Liste stehen: hanzi → [Pinyin, Deutsch]. */
const extra = new Map();
/** Erklärungen aus allen Texten: ein Wort, das nur in einem Text erklärt ist, hat so überall eine Bedeutung. */
const anyGlossary = new Map();
const noMeaning = new Set();

const files = readdirSync(join(root, 'tools/texts-src')).filter((f) => f.endsWith('.json')).sort();
for (const file of files) for (const src of JSON.parse(readFileSync(join(root, 'tools/texts-src', file), 'utf8'))) {
  for (const [w, de] of Object.entries(src.glossary ?? {})) if (!anyGlossary.has(w)) anyGlossary.set(w, de);
}
const texts = [];
let failed = false;

for (const file of files) {
  for (const src of JSON.parse(readFileSync(join(root, 'tools/texts-src', file), 'utf8'))) {
    const names = src.names ?? [];
    const glossary = src.glossary ?? {};
    let total = 0, known = 0;
    const unknown = new Set();
    const sentences = src.sentences.map((s) => {
      const raw = s.zh.split(/\s+/).filter(Boolean);
      const tokens = raw.map((t) => t.split('|')[0]);
      const words = raw.map((t, k) => {
        const [w, forced] = t.split('|');
        if (PUNCT.test(w)) return { w };
        const p = forced ? forced.replace(/~/g, ' ') : wordPinyin(w, tokens[k + 1]);
        total++;
        const lvl = names.includes(w) ? 0 : levelOf.get(w) ?? partsLevel(w);
        if (glossary[w] || knownAt(w, src.level, names)) known++; else unknown.add(w);
        if (lvl === 0) return { w, p, name: true };
        if (!levelOf.has(w)) {
          const de = glossary[w] ?? extraGloss.get(w)?.de ?? anyGlossary.get(w);
          if (!de) noMeaning.add(w);
          else if (!extra.has(w)) extra.set(w, [p, de]);
        }
        return glossary[w] ? { w, p, l: lvl, g: glossary[w] } : { w, p, l: lvl };
      });
      return { de: s.de, words };
    });
    const coverage = known / total;
    const ok = coverage >= MIN_COVERAGE;
    if (!ok) failed = true;
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${src.id} HSK${src.level} ${(coverage * 100).toFixed(0)} %` +
      (unknown.size ? `  unbekannt: ${[...unknown].join(' ')}` : ''));
    texts.push({
      id: src.id, level: src.level, theme: src.theme, series: src.series ?? null,
      title: src.title, sentences, questions: src.questions ?? [],
      coverage: Math.round(coverage * 100),
    });
  }
}

writeFileSync(join(root, 'assets/data/texts.json'), JSON.stringify({ texts, extra: [...extra].map(([w, [p, de]]) => [w, p, de]) }));
console.log(`${texts.length} Texte geschrieben.`);

// Wörter mit eigener Aufnahme (tools/audio/make-audio.py): zuerst jedes Wort der Texte mit der Lesart aus dem Text,
// dann alle übrigen Wörter der HSK-Liste. Gleiche Reihenfolge für jede Stimme.
const spoken = new Map();
for (const t of texts) for (const s of t.sentences) for (const w of s.words) {
  // 一 und 不 allein in Grundform (yī, bù), nicht mit dem Tonwechsel aus dem Satz.
  if (w.p && !spoken.has(w.w)) spoken.set(w.w, w.w === '一' ? 'yī' : w.w === '不' ? 'bù' : w.p);
}
for (const [h, py] of vocab.words) if (!spoken.has(h)) spoken.set(h, isolatedPinyin(h, py));
writeFileSync(join(root, 'tools/audio/words.json'),
  '[\n' + [...spoken].map((e) => JSON.stringify(e)).join(',\n') + '\n]\n');
console.log(`${spoken.size} Wörter für Aufnahmen.`);
if (noMeaning.size) {
  console.error(`Ohne deutsche Bedeutung (in tools/gloss-extra.txt oder glossary ergänzen): ${[...noMeaning].join(' ')}`);
  process.exit(1);
}
if (failed) { console.error(`Mindestens ein Text liegt unter ${MIN_COVERAGE * 100} %.`); process.exit(1); }

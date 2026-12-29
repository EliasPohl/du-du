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
import { eigennamen, grossGeschrieben } from './eigennamen.mjs';
import { lesarten } from './lesarten.mjs';
import { isLight, isLightInside } from './tonwechsel.mjs';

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

/** 不 und 一 ohne Ton (tonwechsel.mjs). */
const LIGHT = { 一: 'yi', 不: 'bu' };
/**
 * Pinyin eines Worts im Satz. Wörterbuch-Pinyin für bekannte mehrsilbige Wörter (richtige neutrale Töne),
 * sonst pinyin-pro je Wort. Tonwechsel von 一 und 不 über Wortgrenzen mit den Wörtern davor und danach,
 * Strukturpartikeln 得 und 地 neutral.
 */
const PARTICLES = { 的: 'de', 得: 'de', 地: 'de', 了: 'le', 着: 'zhe', 过: 'guo', 吗: 'ma', 呢: 'ne', 吧: 'ba', 啊: 'a' };
/** Wörter, bei denen pinyin-pro danebenliegt: andere Lesart als in der Wortliste, fehlender neutraler Ton, Erhua. */
const OWN_PINYIN = {
  摸摸: 'mō mo',
  谁: 'shéi', 和尚: 'hé shang', 记号: 'jì hao', 早点儿: 'zǎo diǎn r', 村子: 'cūn zi', 说说: 'shuō shuo', 摇摇头: 'yáo yao tóu',
  看不清楚: 'kàn bu qīng chu', 怪不得: 'guài bu de', 帐篷: 'zhàng peng', 比划: 'bǐ hua', 公道: 'gōng dao',
  看看: 'kàn kan', 试试: 'shì shi', 看不见: 'kàn bu jiàn', 睡不着: 'shuì bu zháo', 一下子: 'yí xià zi', 粽子: 'zòng zi', 规矩: 'guī ju',
  戒指: 'jiè zhi', 点心: 'diǎn xin',
};

export function wordPinyin(w, next, prev, before) {
  if (PARTICLES[w]) return PARTICLES[w];
  if (OWN_PINYIN[w]) return OWN_PINYIN[w];
  if ((w === '一' || w === '不') && next && !PUNCT.test(next)) {
    if (isLight(w, prev, next, before)) return LIGHT[w];
    return pinyin(w + next, { type: 'array', toneSandhi: true })[0];
  }
  const own = pinyin(w, { type: 'array', toneSandhi: true });
  if (isLightInside(w)) own[1] = LIGHT[w[1]];
  const dict = w.length > 1 ? pinyinOf.get(w)?.split(' ') : null;
  if (dict?.length !== own.length) return own.join(' ');
  // Wörterbuch, denn es kennt leichte Töne und Erhua (一点儿 yì diǎn r). Nur 一 und 不 stehen dort in Grundform: Hier gilt der
  // Tonwechsel, außer sie sind schon leicht (舍不得 shě bu de).
  return dict.map((syl, i) => (LIGHT[w[i]] && syl !== LIGHT[w[i]] ? own[i] : syl)).join(' ');
}

/**
 * Pinyin eines Worts, das allein gesprochen wird (Wortliste). Einzelne Zeichen nach dem Wörterbuch,
 * weil pinyin-pro ohne Zusammenhang bei Mehrfachlesungen rät.
 */
export const isolatedPinyin = (w, dict) => (w.length === 1 ? dict : wordPinyin(w));

const bare = (p) => p.normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g, '').normalize('NFC');
/**
 * Dieselbe Lesart? Der Tonwechsel von 一 und 不 zählt nicht als andere Lesart, ebenso ein neutraler Ton
 * in mehrsilbigen Wörtern (下去 xià qù, xià qu). 只 zhī und zhǐ sind zwei Lesarten.
 */
export function sameReading(w, a, b) {
  if (/[一不]/.test(w)) return true;
  const x = a.toLowerCase().split(' '), y = b.toLowerCase().split(' ');
  return x.length === y.length && x.every((s, i) => s === y[i]
    || (w.length > 1 && bare(s) === bare(y[i]) && (bare(s) === s || bare(y[i]) === y[i])));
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
/** Lesarten aus tools/lesarten.txt, die in den Texten vorkommen, und Stellen, an denen ein Eintrag fehlt. */
const usedReadings = new Set();
const unknownReadings = [];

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
        const p = forced ? forced.replace(/~/g, ' ') : wordPinyin(w, tokens[k + 1], tokens[k - 1], tokens[k - 2]);
        total++;
        const lvl = names.includes(w) ? 0 : levelOf.get(w) ?? partsLevel(w);
        if (glossary[w] || knownAt(w, src.level, names)) known++; else unknown.add(w);
        if (lvl === 0) return { w, p, name: true };
        const listed = pinyinOf.get(w);
        if (listed && !glossary[w] && !sameReading(w, p, listed)) {
          if (lesarten.has(`${w} ${p}`)) usedReadings.add(`${w} ${p}`);
          else unknownReadings.push(`${src.id}: ${w} ${p} (Wortliste: ${listed})`);
        }
        if (!levelOf.has(w)) {
          const de = glossary[w] ?? extraGloss.get(w)?.de ?? anyGlossary.get(w);
          if (!de) noMeaning.add(w);
          else if (!extra.has(w)) extra.set(w, [p, de]);
        }
        return glossary[w] ? { w, p, l: lvl, g: glossary[w] } : { w, p, l: lvl };
      });
      return { de: s.de, words };
    });
    if (/[|~]/.test(src.title.zh)) throw new Error(`${src.id}: Lesart im Titel, dort steht kein Pinyin: ${src.title.zh}`);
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

// Eigennamen groß („Wáng Míng“, tools/eigennamen.txt). In den Sätzen bleiben sie klein, weil an der Schreibung dort die Kennung
// ihrer Aufnahme hängt. Groß macht sie erst die App beim Laden (src/lib/data.ts).
const names = new Map();
for (const t of texts) for (const s of t.sentences) for (const { w, p, name } of s.words) {
  const big = p && grossGeschrieben(w, p, name);
  if (big && big !== p) names.set(w, [w, big, eigennamen.get(w).nurName ? 1 : 0]);
}

writeFileSync(join(root, 'assets/data/texts.json'), JSON.stringify({
  texts, extra: [...extra].map(([w, [p, de]]) => [w, grossGeschrieben(w, p), de]),
  readings: [...lesarten.values()].map(({ w, p, de }) => [w, p, de]),
  names: [...names.values()],
}));
console.log(`${texts.length} Texte geschrieben.`);

// Wörter mit eigener Aufnahme (tools/audio/make-audio.py): zuerst jedes Wort der Texte, dann alle übrigen Wörter der
// HSK-Liste. Gleiche Reihenfolge für jede Stimme. Wörter der Liste klingen so, wie die Liste sie zeigt. Andere Lesarten
// aus den Texten bekommen am Ende eine zweite Aufnahme mit dem Schlüssel „只|zhī“ (src/lib/speech.ts, wordRange).
const spoken = new Map();
const variants = new Map();
for (const t of texts) for (const s of t.sentences) for (const { w, p } of s.words) {
  if (!p) continue;
  if (!spoken.has(w)) {
    const listed = pinyinOf.get(w);
    // 一 und 不 allein in Grundform (yī, bù), nicht mit dem Tonwechsel aus dem Satz.
    spoken.set(w, w === '一' ? 'yī' : w === '不' ? 'bù' : listed && !sameReading(w, p, listed) ? isolatedPinyin(w, listed) : p);
  }
  if (!sameReading(w, p, spoken.get(w))) variants.set(`${w}|${p.replace(/ /g, '')}`, p);
}
for (const [h, py] of vocab.words) if (!spoken.has(h)) spoken.set(h, isolatedPinyin(h, py));
for (const [key, p] of variants) spoken.set(key, p);
writeFileSync(join(root, 'tools/audio/words.json'),
  '[\n' + [...spoken].map((e) => JSON.stringify(e)).join(',\n') + '\n]\n');
console.log(`${spoken.size} Wörter für Aufnahmen.`);
if (noMeaning.size) {
  console.error(`Ohne deutsche Bedeutung (in tools/gloss-extra.txt oder glossary ergänzen): ${[...noMeaning].join(' ')}`);
  process.exit(1);
}
const unusedReadings = [...lesarten.keys()].filter((k) => !usedReadings.has(k));
if (unknownReadings.length || unusedReadings.length) {
  console.error([...unknownReadings.map((x) => `Lesart ohne Bedeutung (in tools/lesarten.txt ergänzen oder im Text erzwingen): ${x}`),
    ...unusedReadings.map((x) => `tools/lesarten.txt: ${x} kommt in keinem Text vor`)].join('\n'));
  process.exit(1);
}
if (failed) { console.error(`Mindestens ein Text liegt unter ${MIN_COVERAGE * 100} %.`); process.exit(1); }

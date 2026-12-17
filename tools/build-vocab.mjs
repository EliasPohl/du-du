// Baut assets/data/vocab.json aus der HSK-3.0-Liste von drkameleon/complete-hsk-vocabulary (MIT).
// Deutsche Bedeutungen aus HanDeDict (CC BY-SA 2.0, github.com/gugray/HanDeDict).
// Aufruf: node tools/build-vocab.mjs [complete.min.json] [handedict.u8]
// Ohne Pfade werden beide Quellen von GitHub geladen.
import { pinyin } from 'pinyin-pro';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GRAMMAR, OTHER, THEMES } from './themes.mjs';
import { manualThemes } from './themes/manual.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = 'https://raw.githubusercontent.com/drkameleon/complete-hsk-vocabulary/main/complete.min.json';
const MAX_LEVEL = 6;

const DE_SRC = 'https://raw.githubusercontent.com/gugray/HanDeDict/master/handedict.u8';
const raw = process.argv[2]
  ? JSON.parse(readFileSync(process.argv[2], 'utf8'))
  : await (await fetch(SRC)).json();
const deRaw = process.argv[3] ? readFileSync(process.argv[3], 'utf8') : await (await fetch(DE_SRC)).text();

// HanDeDict-Zeile: 傳統 简体 [pin1 yin1] /Bedeutung 1/Bedeutung 2/
const plainPinyin = (p) => p.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[0-9\s]/g, '').replace(/ü/g, 'v').replace(/u:/g, 'v');
const german = new Map(); // simplified -> [{ py, senses }]
for (const line of deRaw.split('\n')) {
  const m = /^\S+ (\S+) \[([^\]]*)\] \/(.*)\/\s*$/.exec(line);
  if (!m) continue;
  const senses = m[3].split('/')
    .map((x) => x.split('; Bsp.:')[0].replace(/\s*\((S|V|Adj|Adv|Int|Konj|Präp|Pron|Num|Zähl|Partikel|Eig|Sprichw|vulg|u\.E\.)[^)]*\)\s*$/g, '').trim())
    .map((x) => x.replace(/\s*\((S|V|Adj|Adv|X)\)/g, '').trim())
    .filter((x) => x && !x.startsWith('(Zählwort') && !/^ZEW|\[[a-z]+\d\]/.test(x) && x.length < 90);
  if (!senses.length) continue;
  if (!german.has(m[1])) german.set(m[1], []);
  german.get(m[1]).push({ py: plainPinyin(m[2]), senses });
}
const overrides = JSON.parse(readFileSync(join(root, 'tools/de-overrides.json'), 'utf8'));
function germanFor(hanzi, pinyin) {
  if (overrides[hanzi]) return overrides[hanzi];
  const cands = german.get(hanzi);
  if (!cands) return '';
  const py = plainPinyin(pinyin);
  const same = cands.filter((c) => c.py === py);
  const pick = (same.length ? same : cands);
  const all = [...new Set(pick.flatMap((c) => c.senses))];
  // Kurz halten: höchstens drei Bedeutungen, zusammen unter 70 Zeichen.
  const out = [];
  for (const s of all) { if (out.length >= 3 || (out.join('; ') + s).length > 70) break; out.push(s); }
  return (out.length ? out : all.slice(0, 1)).join('; ');
}

// Neue HSK-Stufen heißen in der Liste "n1" … "n7" (n7 = Stufen 7–9).
const newLevel = (levels) => {
  const n = levels.filter((l) => l.startsWith('n')).map((l) => Number(l.slice(1)));
  return n.length ? Math.min(...n) : null;
};

/**
 * Lesart wählen, wenn ein Wort mehrere hat (z. B. 成功: Ortsname „Chéng gōng“ und „chéng gōng“ = Erfolg).
 * Vorrang: kein Eigenname (Kleinbuchstabe) > gleiche Lesart wie pinyin-pro (häufigste) > meiste Bedeutungen.
 */
// Partikeln: im Satz fast immer neutral, egal welche Lesart das Wörterbuch zuerst nennt.
// Wörter, deren übliche Lesart pinyin-pro allein nicht trifft.
const PREFER = { 只: 'zhǐ', 为: 'wèi', 长: 'cháng', 行: 'xíng' };
const PARTICLE_PINYIN = { 了: 'le', 的: 'de', 地: 'de', 得: 'de', 着: 'zhe', 吗: 'ma', 呢: 'ne', 吧: 'ba', 啊: 'a', 们: 'men' };
const plain = (py) => py.toLowerCase().replace(/\s+/g, '');
function pickForm(e) {
  if (e.f.length === 1) return e.f[0];
  const common = plain(pinyin(e.s, { toneSandhi: false }));
  const score = (f) => (PREFER[e.s] === f.i.y ? 1000 : 0) + (/^[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]/.test(f.i.y) ? 100 : 0)
    + (plain(f.i.y) === common ? 10 : 0) + (/^[^ ]*[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(f.i.y) ? 5 : 0)
    + Math.min(f.m.length, 4);
  return [...e.f].sort((a, b) => score(b) - score(a))[0];
}

const words = [];
for (const e of raw) {
  const level = newLevel(e.l);
  if (!level || level > MAX_LEVEL) continue;
  const form = pickForm(e);
  const meanings = form.m.slice(0, 3).map((m) => m.replace(/\s+/g, ' ').trim());
  words.push({
    h: e.s,
    p: PARTICLE_PINYIN[e.s] ?? form.i.y,
    m: meanings.join('; '),
    de: germanFor(e.s, form.i.y),
    l: level,
    q: e.q ?? 999999,
  });
}
words.sort((a, b) => a.l - b.l || a.q - b.q);

// Themen von Hand (tools/themes/hskN.txt). Nicht genannte Wörter: „Weitere Wörter“.
const manual = manualThemes(words.map((w) => ({ hanzi: w.h, level: w.l })));
for (const p of manual.problems) console.warn(p);
for (const w of words) w.t = manual.byLevel.get(w.l)?.get(w.h) ?? [OTHER.id];

const themes = [...THEMES, GRAMMAR, OTHER].map(({ id, label, icon }) => ({ id, label, icon }));
const data = {
  source: SRC, license: 'MIT (c) Yanis Zafirópulos; deutsche Bedeutungen: HanDeDict, CC BY-SA 2.0', themes,
  // Kompakt: [hanzi, pinyin, englisch, stufe, themen, deutsch]
  words: words.map((w) => [w.h, w.p, w.m, w.l, w.t, w.de]),
};
writeFileSync(join(root, 'assets/data/vocab.json'), JSON.stringify(data));

const perLevel = {};
for (const w of words) perLevel[w.l] = (perLevel[w.l] ?? 0) + 1;
const perTheme = {};
for (const w of words) for (const t of w.t) perTheme[t] = (perTheme[t] ?? 0) + 1;
console.log('Wörter pro Stufe:', perLevel);
console.log('mit deutscher Bedeutung:', words.filter((w) => w.de).length, 'von', words.length);
console.log('Wörter pro Thema:', perTheme);

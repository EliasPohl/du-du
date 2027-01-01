// Baut assets/data/vocab.json aus der HSK-3.0-Liste von drkameleon/complete-hsk-vocabulary (MIT).
// Deutsche Bedeutungen: tools/de-overrides.json, gekürzt und berichtigt nach HanDeDict (CC BY-SA 2.0, github.com/gugray/HanDeDict).
// Fehlt dort ein neues Wort, kommt der rohe Eintrag aus HanDeDict. Der ist oft irreführend: lesen und eintragen.
// Aufruf: node tools/build-vocab.mjs [complete.min.json] [handedict.u8]
// Ohne Pfade werden beide Quellen von GitHub geladen.
import { pinyin } from 'pinyin-pro';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { distinct } from './bedeutung.mjs';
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
/** Silben mit Tonziffer, aus „dong1 xi5“ und aus „dōng xi“: Nur so bekommt 降 jiàng „sinken“ und nicht xiáng „sich ergeben“. */
const MARKS = '\u0304\u0301\u030c\u0300';
const tonePinyin = (p) => p.toLowerCase().replace(/u:/g, 'ü').trim().split(/\s+/).map((s) => {
  const mark = MARKS.indexOf(/[\u0304\u0301\u030c\u0300]/.exec(s.normalize('NFD'))?.[0] ?? '-') + 1;
  return plainPinyin(s) + (/[1-5]$/.exec(s)?.[0] ?? (mark || 5));
}).join(' ');
const german = new Map(); // simplified -> [{ py, tones, senses }]
for (const line of deRaw.split('\n')) {
  const m = /^\S+ (\S+) \[([^\]]*)\] \/(.*)\/\s*$/.exec(line);
  if (!m) continue;
  const senses = m[3].split('/')
    .map((x) => x.split('; Bsp.:')[0].replace(/\s*\((S|V|Adj|Adv|Int|Konj|Präp|Pron|Num|Zähl|Partikel|Eig|Sprichw|vulg|u\.E\.)[^)]*\)\s*$/g, '').trim())
    .map((x) => x.replace(/\s*\((S|V|Adj|Adv|X)\)/g, '').trim())
    .filter((x) => x && !x.startsWith('(Zählwort') && !/^ZEW|\[[a-z]+\d\]/.test(x) && x.length < 90);
  if (!senses.length) continue;
  if (!german.has(m[1])) german.set(m[1], []);
  german.get(m[1]).push({ py: plainPinyin(m[2]), tones: tonePinyin(m[2]), senses });
}
const overrides = JSON.parse(readFileSync(join(root, 'tools/de-overrides.json'), 'utf8'));
function germanFor(hanzi, pinyin) {
  if (overrides[hanzi]) return overrides[hanzi];
  const cands = german.get(hanzi);
  if (!cands) return '';
  const py = plainPinyin(pinyin);
  const same = cands.filter((c) => c.py === py);
  const exact = same.filter((c) => c.tones === tonePinyin(pinyin));
  const pick = exact.length ? exact : same.length ? same : cands;
  const all = [...new Set(pick.flatMap((c) => c.senses))];
  // Kurz halten: höchstens drei Bedeutungen, zusammen unter 70 Zeichen.
  const out = [];
  for (const s of all) { if (out.length >= 3 || (out.join('; ') + s).length > 70) break; out.push(s); }
  return distinct((out.length ? out : all.slice(0, 1)).join('; '));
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
// Wörter, deren übliche Lesart pinyin-pro allein nicht trifft. Weitere Lesarten im Satz: tools/lesarten.txt.
const PREFER = { 只: 'zhǐ', 为: 'wèi', 长: 'cháng', 行: 'xíng' };
/**
 * Lesarten, die in der Quelle nicht zur Bedeutung passen (东西 dōng xī „Ost und West“ statt dōng xi „Sache“) oder deren
 * Silben falsch getrennt sind. Abgeglichen mit dem amtlichen HSK-Lehrplan 2025. Erhua als eigene Silbe r, wie in den Texten.
 */
const FIX_PINYIN = {
  东西: 'dōng xi', 告诉: 'gào su', 地方: 'dì fang', 干: 'gàn', 多少: 'duō shao', 子: 'zi', 教: 'jiāo', 网上: 'wǎng shang',
  故事: 'gù shi', 数: 'shǔ', 留下: 'liú xia', 早晨: 'zǎo chen', 精神: 'jīng shen', 血: 'xiě', 生意: 'shēng yi', 费用: 'fèi yong',
  工夫: 'gōng fu', 妻子: 'qī zi', 老婆: 'lǎo po', 切: 'qiē', 人家: 'rén jia', 卷: 'juǎn', 恶心: 'ě xin', 下载: 'xià zài',
  口袋: 'kǒu dai', 大方: 'dà fang', 大爷: 'dà ye', 学问: 'xué wen', 熟悉: 'shú xi', 夹: 'jiā', 买卖: 'mǎi mai', 咳: 'ké',
  大都: 'dà dū', 月饼: 'yuè bing', 啦: 'la', 队伍: 'duì wu', 当天: 'dàng tiān', 钻: 'zuān', 铺: 'pū', 薪水: 'xīn shui',
  没法儿: 'méi fǎ r', 小偷儿: 'xiǎo tōu r', 不一会儿: 'bù yí huì r', 胡同儿: 'hú tòng r', 名牌儿: 'míng pái r',
  笑话儿: 'xiào hua r', 有劲儿: 'yǒu jìn r', 有空儿: 'yǒu kòng r',
  这时候: 'zhè shí hou', 见过: 'jiàn guo', 能不能: 'néng bù néng', 眼里: 'yǎn li', 电动车: 'diàn dòng chē', 城里: 'chéng li',
  很难说: 'hěn nán shuō', 指着: 'zhǐ zhe', 策略: 'cè lüè', 战略: 'zhàn lüè', 忽略: 'hū lüè',
};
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
  const p = FIX_PINYIN[e.s] ?? PARTICLE_PINYIN[e.s] ?? form.i.y;
  const meanings = form.m.slice(0, 3).map((m) => m.replace(/\s+/g, ' ').trim());
  words.push({
    h: e.s,
    p,
    m: distinct(meanings.join('; ')),
    de: germanFor(e.s, p),
    l: level,
    q: e.q ?? 999999,
  });
}
words.sort((a, b) => a.l - b.l || a.q - b.q);

// Themen von Hand (tools/themes/hskN.txt). Nicht genannte Wörter: „Weitere Wörter“.
const manual = manualThemes(words.map((w) => ({ hanzi: w.h, level: w.l })));
for (const p of manual.problems) console.warn(p);
for (const w of words) w.t = manual.byLevel.get(w.l)?.get(w.h) ?? [OTHER.id];

// Pinyin steht Silbe für Silbe unter den Zeichen und steuert die Aufnahme. Passt die Zahl nicht, ist die Quelle unsauber.
const uneven = words.filter((w) => w.p.split(' ').length !== [...w.h].length || /[\d:]/.test(w.p));
if (uneven.length) throw new Error(`Pinyin passt nicht zur Zeichenzahl (FIX_PINYIN ergänzen): ${uneven.map((w) => `${w.h} ${w.p}`).join(', ')}`);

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

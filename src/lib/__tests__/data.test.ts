import { describe, expect, it } from 'vitest';
import {
  glossOf, levelChar, levelsWithTexts, lookupWord, meaningOf, sealChar, textById, TEXTS, themeById, THEMES, WORDS,
} from '../data';
import { currentStreak, dayKey, nextStreak } from '../days';
import { feedback, scoreAttempt } from '../scoring';

describe('Datenzugriff', () => {
  it('findet Wörter, Themen und Texte', () => {
    expect(lookupWord('猫')?.level).toBe(2);
    expect(lookupWord('不存在的词')).toBeUndefined();
    expect(themeById(THEMES[0].id)?.label).toBeTruthy();
    expect(themeById('gibt-es-nicht')).toBeUndefined();
    expect(textById(TEXTS[0].id)?.title.zh).toBeTruthy();
    expect(textById('nope')).toBeUndefined();
  });

  it('liefert Stufen mit Texten aufsteigend', () => {
    const l = levelsWithTexts();
    expect(l).toEqual([...l].sort());
    expect(l[0]).toBe(1);
  });

  it('zeigt Deutsch, sonst gekürztes Englisch', () => {
    const w = lookupWord('猫')!;
    expect(meaningOf(w)).toBe(w.de);
    expect(meaningOf({ ...w, de: '', meaning: 'a; b; c' })).toBe('a; b');
    expect(WORDS.every((x) => typeof x.de === 'string')).toBe(true);
  });
});

describe('Sagen & Fabeln', () => {
  const sagen = TEXTS.filter((t) => t.theme === 'sagen');
  it('gibt es als Thema für Geschichten, aber nicht für Wörter', () => {
    expect(themeById('sagen')?.label).toBe('Sagen & Fabeln');
    expect(THEMES.some((t) => t.id === 'sagen')).toBe(false);
    expect([2, 3, 4, 5].every((level) => sagen.some((t) => t.level === level))).toBe(true);
  });
  it('erklärt jede Redewendung, die im Titel steht und im Text vorkommt', () => {
    for (const t of sagen) {
      const idiom = t.sentences.flatMap((s) => s.words).find((w) => w.w === t.title.zh);
      if (idiom) expect(idiom.g, t.id).toContain('wörtlich');
    }
  });
  it('jeder Text hat ein bekanntes Thema', () => {
    for (const t of TEXTS) expect(themeById(t.theme), t.id).toBeDefined();
  });
});

describe('Zeichen mit zwei Lesarten', () => {
  const token = (id: string, w: string) => textById(id)!.sentences.flatMap((s) => s.words).find((t) => t.w === w)!;
  it('zeigen im Text die Bedeutung, die zur Aussprache passt', () => {
    expect(token('h1-wang-jia', '只')).toMatchObject({ p: 'zhī' });
    expect(glossOf(token('h1-wang-jia', '只'))).toBe('Zählwort für Tiere');
    expect(glossOf({ w: '只', p: 'zhǐ' })).toBeUndefined(); // wie in der Liste: „nur“
    expect(glossOf(token('h3-ba-miao-zhu-zhang', '种'))).toBe('pflanzen, anbauen');
    expect(glossOf({ w: '得', p: 'de' })).toBeUndefined(); // Partikel wie in der Liste
    expect(glossOf({ w: '周', p: 'zhōu', name: true })).toBeUndefined();
  });
  it('stehen in der Liste mit der Lesart, die zur Bedeutung gehört', () => {
    const p = (h: string) => lookupWord(h)?.pinyin;
    expect([p('东西'), p('干'), p('教'), p('夹'), p('有空儿')]).toEqual(['dōng xi', 'gàn', 'jiāo', 'jiā', 'yǒu kòng r']);
    expect(lookupWord('东西')?.de).toBe('Sache, Ding'); // nicht „Ost und West“
    for (const w of WORDS) expect(w.pinyin.split(' ').length, `${w.hanzi} ${w.pinyin}`).toBe([...w.hanzi].length);
  });
  it('Titel enthalten keine Steuerzeichen für die Lesart', () => {
    for (const t of TEXTS) expect(t.title.zh, t.id).not.toMatch(/[|~]/);
  });
});

describe('Deutsche Bedeutungen', () => {
  it('nennen bei häufigen Wörtern den üblichen Sinn zuerst, ohne Kürzel aus dem Wörterbuch', () => {
    const first = (h: string) => lookupWord(h)?.de.split(/[,;]/)[0];
    expect([first('要'), first('和'), first('告诉'), first('累'), first('就')]).toEqual(['wollen', 'und', 'sagen', 'müde', 'gleich']);
    for (const w of WORDS.filter((x) => x.level <= 4)) expect(w.de, w.hanzi).not.toMatch(/\((P|Pron|Redew|Konj|Art|Num)\)|Radikal Nr/);
  });
});

describe('Tage', () => {
  it('formatiert den Tag lokal mit führenden Nullen', () => {
    expect(dayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(dayKey()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('zählt die Serie über Monatsgrenzen', () => {
    expect(nextStreak(4, '2026-11-30', '2026-12-01')).toBe(5);
    expect(nextStreak(0, '2026-12-01', '2026-12-01')).toBe(1);
    expect(currentStreak(3, null, '2026-12-01')).toBe(0);
  });
});

describe('Rückmeldung', () => {
  const s = TEXTS[0].sentences[0];
  it('lobt bei fehlerfreiem Sprechen', () => {
    const full = s.words.map((t) => t.w).join('');
    expect(feedback(scoreAttempt(s, full)).title).toBe('Sehr gut!');
  });
  it('bittet um lauteres Sprechen, wenn wenig ankam', () => {
    expect(feedback(scoreAttempt(s, '')).title).toBe('Nochmal?');
  });
});

describe('Siegel', () => {
  it('nimmt das letzte Inhaltszeichen und überspringt Partikeln', () => {
    expect(sealChar({ id: 'x', title: { zh: '王 明 的 家', de: '' } })).toBe('家');
    expect(sealChar({ id: 'x', title: { zh: '下雨 了', de: '' } })).toBe('雨');
    expect(sealChar({ id: 'h1-zao-shang', title: { zh: '早上', de: '' } })).toBe('早');
  });
  it('gibt jedem Text ein chinesisches Zeichen', () => {
    for (const t of TEXTS) expect(sealChar(t)).toMatch(/^[㐀-鿿]$/);
  });
  it('jedes Siegel kommt nur einmal vor', () => {
    const seen = new Map<string, string>();
    const dupes: string[] = [];
    for (const t of TEXTS) {
      const ch = sealChar(t);
      if (seen.has(ch)) dupes.push(`${ch}: ${seen.get(ch)}, ${t.id}`);
      seen.set(ch, t.id);
    }
    expect(dupes).toEqual([]);
  });
  it('schreibt Stufen als chinesische Zahl', () => {
    expect(levelChar(1)).toBe('一');
    expect(levelChar(6)).toBe('六');
  });
});

describe('Siegel je Stufe', () => {
  it('sind innerhalb einer Stufe verschieden', () => {
    for (const level of levelsWithTexts()) {
      const chars = TEXTS.filter((t) => t.level === level).map(sealChar);
      expect(new Set(chars).size, `HSK ${level}: ${chars.join('')}`).toBe(chars.length);
    }
  });
});

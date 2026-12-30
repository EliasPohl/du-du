import { describe, expect, it } from 'vitest';
import { DAILY, reminderConfirmText, reminderContent, reminderId, reminderLabel, reminderTimes, REMINDER_DAYS } from '../reminder';

const at = (d: string, h: number, m = 0) => { const [y, mo, da] = d.split('-').map(Number); return new Date(y, mo - 1, da, h, m); };

describe('Tägliche Erinnerung', () => {
  it('plant sieben Tage zur vollen Stunde, heute mit, wenn noch nicht gelernt', () => {
    const t = reminderTimes(at('2026-12-18', 9), 18, false);
    expect(t).toHaveLength(REMINDER_DAYS);
    expect(t[0]).toEqual(at('2026-12-18', 18));
    expect(t[6]).toEqual(at('2026-12-24', 18));
  });

  it('heute keine, wenn schon gelernt; dann sechs weitere Tage', () => {
    const t = reminderTimes(at('2026-12-18', 9), 18, true);
    expect(t).toHaveLength(REMINDER_DAYS - 1);
    expect(t[0]).toEqual(at('2026-12-19', 18));
  });

  it('heute keine, wenn die Uhrzeit vorbei ist (auch genau zur Stunde)', () => {
    expect(reminderTimes(at('2026-12-18', 20, 30), 18, false)[0]).toEqual(at('2026-12-19', 18));
    expect(reminderTimes(at('2026-12-18', 18), 18, false)[0]).toEqual(at('2026-12-19', 18));
  });

  it('über Monats- und Jahresgrenzen', () => {
    const t = reminderTimes(at('2026-12-30', 21), 8, false, 3);
    expect(t).toEqual([at('2026-12-31', 8), at('2027-01-01', 8)]);
  });

  it('jeder Tag hat eine eigene Kennung, der Teil vor dem @ bleibt gleich', () => {
    const ids = reminderTimes(at('2026-12-30', 21), 8, false, 4).map(reminderId);
    expect(ids).toEqual(['erinnerung@2026-12-31', 'erinnerung@2027-01-01', 'erinnerung@2027-01-02']);
    expect(new Set(ids.map((id) => id.split('@')[0]))).toEqual(new Set([DAILY]));
  });

  it('Text wechselt täglich und ist am selben Tag gleich', () => {
    const a = reminderContent(at('2026-12-18', 8));
    expect(a).toEqual(reminderContent(at('2026-12-18', 20)));
    expect(a.body).not.toBe(reminderContent(at('2026-12-19', 8)).body);
    expect(a.title).toBe('Zeit für Chinesisch');
  });

  it('Beschriftung', () => {
    expect(reminderLabel(false, 18)).toBe('Aus');
    expect(reminderLabel(true, 8)).toContain('um 8 Uhr');
  });

  it('Bestätigung nennt die Uhrzeit', () => {
    expect(reminderConfirmText(20)).toContain('um 20 Uhr');
  });
});

import { describe, expect, it } from 'vitest';
import { deviceHint, errorReport, feedbackMessage, feedbackTitle, issueUrl, joinDictation, REPO_URL } from '../feedback';

const ctx = { screen: '/lesson/h1-wang-jia', platform: 'web (iPhone/iPad)', version: '0.1.0', date: '2026-12-16T15:00:00Z' };

describe('feedback', () => {
  it('Titel aus der ersten Zeile, gekürzt', () => {
    expect(feedbackTitle('  Die Schrift ist zu klein\nund mehr')).toBe('Feedback: Die Schrift ist zu klein');
    expect(feedbackTitle('')).toBe('Feedback');
    const t = feedbackTitle('a'.repeat(100));
    expect(t.length).toBeLessThanOrEqual(70);
    expect(t.endsWith('…')).toBe(true);
  });

  it('Issue-Link enthält Text, Bildschirm, Version und Label', () => {
    const url = new URL(issueUrl('Knopf zu klein', ctx));
    expect(url.origin + url.pathname).toBe(`${REPO_URL}/issues/new`);
    expect(url.searchParams.get('labels')).toBe('feedback');
    const body = url.searchParams.get('body') ?? '';
    expect(body).toContain('Knopf zu klein');
    expect(body).toContain('Bildschirm: /lesson/h1-wang-jia');
    expect(body).toContain('Version: 0.1.0');
    expect(body).toContain('Datum: 2026-12-16');
  });

  it('sehr langer Text wird gekürzt, Umlaute und Zeichen bleiben erhalten', () => {
    const url = new URL(issueUrl('ä读'.repeat(5000), ctx));
    const body = url.searchParams.get('body') ?? '';
    expect(body).toContain('[… gekürzt]');
    expect(body.startsWith('ä读')).toBe(true);
  });

  it('Nachricht ohne Bildschirm', () => {
    const m = feedbackMessage(' Schön! ', { ...ctx, screen: undefined });
    expect(m).toContain('Schön!');
    expect(m).not.toContain('Bildschirm');
    expect(m).toContain('(Version: 0.1.0)');
  });

  it('Gerät grob erkennen', () => {
    expect(deviceHint('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)')).toBe('iPhone/iPad');
    expect(deviceHint('Mozilla/5.0 (Linux; Android 14)')).toBe('Android');
    expect(deviceHint('Mozilla/5.0 (Windows NT 10.0)')).toBe('Windows');
    expect(deviceHint('Mozilla/5.0 (Macintosh)')).toBe('Mac');
    expect(deviceHint('curl')).toBeUndefined();
    expect(deviceHint(undefined)).toBeUndefined();
  });

  it('Diktat anhängen', () => {
    expect(joinDictation('', ' hallo ')).toBe('hallo');
    expect(joinDictation('Erst', 'dann')).toBe('Erst dann');
    expect(joinDictation('Erst ', 'dann')).toBe('Erst dann');
    expect(joinDictation('Erst', '  ')).toBe('Erst');
  });

  it('Fehlerbericht nennt Fehler, Gerät und Version, aber keinen Stapel, und ist kurz', () => {
    const ctx = { platform: 'android', version: 'abc123', date: '2026-12-18T12:00:00Z' };
    const err = new TypeError('x is undefined');
    err.stack = 'geheimer/pfad.js:1:1';
    const msg = errorReport(err, ctx);
    expect(msg).toContain('Fehler in der App: TypeError: x is undefined');
    expect(msg).toContain('(Gerät: android)');
    expect(msg).toContain('(Version: abc123)');
    expect(msg).not.toContain('pfad.js');
    expect(errorReport(new Error('a'.repeat(1000)), ctx).length).toBeLessThan(450);
    expect(errorReport({}, ctx)).toContain('Fehler in der App: Error:');
  });
});


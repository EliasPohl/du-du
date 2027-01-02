import { describe, expect, it } from 'vitest';
import { injectHead, manifest } from '../web-pages.mjs';

const html = '<!DOCTYPE html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1"><title>Dúdu</title></head><body></body></html>';

describe('web-pages', () => {
  it('fügt Manifest, Apple-Icon und Vollbild-Tags ein', () => {
    const out = injectHead(html, '/du-du');
    expect(out).toContain('<link rel="manifest" href="/du-du/manifest.webmanifest">');
    expect(out).toContain('<link rel="apple-touch-icon" href="/du-du/apple-touch-icon.png">');
    expect(out).toContain('apple-mobile-web-app-capable');
    expect(out).toContain('viewport-fit=cover');
    expect(out).toContain('<html lang="de" translate="no">');
    expect(out).toContain('<meta name="google" content="notranslate">');
    expect(out.indexOf('manifest')).toBeLessThan(out.indexOf('</head>'));
  });

  it('lädt einmal neu, wenn der Programmcode nicht ankommt, aber nicht immer wieder', () => {
    const code = /<script>(.*?)<\/script>/.exec(injectHead(html, '/du-du'))[1];
    const storage = {};
    let onError;
    let reloads = 0;
    let now = 1_000_000;
    new Function('addEventListener', 'sessionStorage', 'setTimeout', 'location', 'Date', code)(
      (_, listener) => { onError = listener; }, storage, (run) => run(), { reload: () => { reloads += 1; } }, { now: () => now });
    onError({ target: { tagName: 'IMG' } });
    onError({ target: {} }); // ein Fehler im Programm selbst, kein fehlendes Skript
    expect(reloads).toBe(0);
    onError({ target: { tagName: 'SCRIPT' } });
    onError({ target: { tagName: 'SCRIPT' } });
    expect(reloads).toBe(1);
    now += 61_000;
    onError({ target: { tagName: 'SCRIPT' } });
    expect(reloads).toBe(2);
  });

  it('setzt viewport-fit nur einmal und bricht ohne head ab', () => {
    const twice = injectHead(injectHead(html, '/du-du').replace(/<link[^>]*>|<meta name="(apple|mobile|theme)[^>]*>/g, ''), '/du-du');
    expect(twice.match(/viewport-fit/g)).toHaveLength(1);
    expect(() => injectHead('<html></html>', '/du-du')).toThrow();
  });

  it('Manifest mit Pfad, Vollbild und Icons', () => {
    const m = manifest('/du-du');
    expect(m.start_url).toBe('/du-du/');
    expect(m.scope).toBe('/du-du/');
    expect(m.display).toBe('standalone');
    expect(m.icons.map((i) => i.sizes)).toEqual(['192x192', '512x512']);
  });
});

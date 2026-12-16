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
    expect(out).toContain('<html lang="de"');
    expect(out.indexOf('manifest')).toBeLessThan(out.indexOf('</head>'));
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

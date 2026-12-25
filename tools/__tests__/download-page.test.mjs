import { describe, expect, it } from 'vitest';
import { downloadPage, newestApk, RELEASES_PAGE } from '../download-page.mjs';

const release = (tag, date, extra = {}) => ({
  tag_name: tag, published_at: date, draft: false,
  assets: [{ name: `${tag}.apk`, state: 'uploaded', size: 96326335, browser_download_url: `https://github.com/x/${tag}.apk` }],
  ...extra,
});

describe('download-page', () => {
  it('nimmt die neueste APK, unabhängig von der Reihenfolge', () => {
    const list = [release('apk-1', '2026-12-19T10:00:00Z'), release('apk-3', '2026-12-23T15:00:00Z'), release('apk-2', '2026-12-23T11:00:00Z')];
    expect(newestApk(list)).toEqual({ url: 'https://github.com/x/apk-3.apk', mb: 96 });
  });

  it('übergeht Entwürfe, andere Releases und Releases ohne fertige APK', () => {
    const list = [
      release('apk-4', '2026-12-27T00:00:00Z', { draft: true }),
      release('v1.0', '2026-12-26T00:00:00Z'),
      release('apk-3', '2026-12-25T00:00:00Z', { assets: [] }),
      release('apk-1', '2026-12-19T00:00:00Z'),
    ];
    expect(newestApk(list).url).toBe('https://github.com/x/apk-1.apk');
    expect(newestApk([])).toBeNull();
    expect(newestApk({ message: 'rate limit' })).toBeNull();
  });

  it('Seite hat einen festen Link als Rückfall und ein lauffähiges Skript', () => {
    expect(downloadPage('/du-du', { url: 'https://github.com/x/a.apk', mb: 96 })).toContain('id="apk" href="https://github.com/x/a.apk"');
    const html = downloadPage('/du-du', null);
    expect(html).toContain(`id="apk" href="${RELEASES_PAGE}"`);
    expect(html).toContain('id="web" href="/du-du/" hidden');
    expect(() => new Function(html.match(/<script>([\s\S]*)<\/script>/)[1])).not.toThrow();
  });
});

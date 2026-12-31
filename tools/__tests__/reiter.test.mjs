import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const lies = (datei) => readFileSync(datei, 'utf8');

// Liegt eine Seite nicht mehr neben der sichtbaren, bleibt sie auf Android manchmal unsichtbar über ihr liegen und fängt jeden Tipp ab.
// Darum bleiben alle Reiter liegen (src/ui/pager.android.ts, Issue #147). Eine neue Version der Pakete kann das still wieder aufheben.
describe('Alle Reiter bleiben auf Android nebeneinander liegen', () => {
  it('auch wenn einer dazukommt', () => {
    const reiter = readdirSync('src/app/(tabs)').filter((d) => d !== '_layout.tsx');
    expect(Number(lies('src/ui/pager.android.ts').match(/PAGES_KEPT = (\d+)/)[1])).toBe(reiter.length - 1);
    expect(lies('src/app/(tabs)/_layout.tsx')).toContain("import '@/ui/pager';");
  });
  it('und das Paket nimmt die Vorgabe noch an', () => {
    // React kennt Vorgaben (defaultProps) nur noch bei Klassen. Ist der Umblätterer keine mehr, muss die Einstellung anders hinein.
    expect(lies('node_modules/react-native-pager-view/lib/module/PagerView.js')).toContain('export class PagerView extends React.Component');
    expect(lies('node_modules/react-native-pager-view/android/src/main/java/com/reactnativepagerview/ComposePagerView.kt'))
      .toContain('offscreenPageLimitState.value.coerceAtLeast(0)');
    expect(lies('node_modules/react-native-tab-view/lib/module/PagerViewAdapter.js')).not.toContain('offscreenPageLimit');
  });
});

// Der Umblätterer aus dem Paket verlor auf dem iPhone Seiten (Issue #149) und blieb beim ersten Wischen dazwischen hängen (Issue #161).
describe('Auf iPhone und iPad blättert die eigene Ansicht', () => {
  const { resolveRequest } = createRequire(import.meta.url)('../../metro.config.js').resolver;
  const paket = 'node_modules/react-native-tab-view/lib/module/TabView.js';
  const findet = (name, platform, von = paket) => resolveRequest({ originModulePath: resolve(von), resolveRequest: () => ({ filePath: 'wie immer' }) }, name, platform).filePath;

  it('und nur dort', () => {
    expect(findet('./Pager', 'ios')).toBe(resolve('src/ui/scroll-pager.tsx'));
    expect(findet('./Pager', 'android')).toBe('wie immer');
    expect(findet('./Pager', 'web')).toBe('wie immer');
    expect(findet('./TabBar', 'ios')).toBe('wie immer');
    expect(findet('./Pager', 'ios', 'src/ui/kit.tsx')).toBe('wie immer');
  });
  it('und das Paket sucht den Umblätterer noch an derselben Stelle', () => {
    expect(lies(paket)).toContain("import { Pager } from './Pager';");
    // Diese Werkzeuge gibt der Umblätterer zurück. Kommt eines dazu, muss src/ui/scroll-pager.tsx es auch liefern.
    expect(lies(paket)).toMatch(/children: \(\{\s+position,\s+render,\s+addEnterListener,\s+jumpTo\s+\}\) =>/);
  });
  it('und ein Tipp auf die Leiste springt zur Seite', () => {
    expect(lies('src/app/(tabs)/_layout.tsx')).toContain("animationEnabled: Platform.OS !== 'ios'");
  });
});

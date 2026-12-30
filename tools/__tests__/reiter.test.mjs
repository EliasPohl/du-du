import { readdirSync, readFileSync } from 'node:fs';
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

// Beim Gleiten blieb auf dem iPhone manchmal eine Seite leer (Issue #149). Springt der Umblätterer, setzt tab-view die Markierung selbst.
describe('Auf dem iPhone springt ein Tipp auf die Leiste zur Seite', () => {
  it('und das Paket kennt die Einstellung noch', () => {
    expect(lies('src/app/(tabs)/_layout.tsx')).toContain("animationEnabled: Platform.OS !== 'ios'");
    expect(lies('node_modules/react-native-tab-view/lib/module/PagerViewAdapter.js'))
      .toMatch(/setPageWithoutAnimation\(index\);\s+position\.setValue\(index\);/);
  });
});

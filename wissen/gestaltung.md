---
stand: 2026-12-16
sicherheit: gemischt
---

# Gestaltung und Bedienung: Leitlinie

Ergänzt die allgemeinen [Design-Leitlinien](guidelines/app-guidelines-design.md) und [UX/UI-Leitlinien](guidelines/app-guidelines-ux-ui.md) um die Regeln dieser App. Wo diese Seite strenger ist, gilt sie.

Gilt für jede sichtbare Änderung. Quellen: [Material Design 3](https://m3.material.io/) (Allgemein),
[Android Accessibility](https://developer.android.com/guide/topics/ui/accessibility/apps) (Allgemein),
[WCAG 2.2](https://www.w3.org/TR/WCAG22/) (Allgemein). Zielnutzer: Erwachsener, eher älter, lernt in Ruhe.

## Messbare Regeln (Tests prüfen, was sich prüfen lässt)

| Regel | Wert | Geprüft durch |
|---|---|---|
| Touch-Ziel jedes bedienbaren Elements | ≥ 48 × 48 dp | `e2e/ux.spec.ts` |
| Hauptaktion je Bildschirm | ≥ 56 dp hoch, volle Breite oder klar größer als alles andere | `e2e/ux.spec.ts` |
| Fließtext | ≥ 17 sp, Zeilenhöhe ≥ 1,4 | Typo-Skala in `src/ui/theme.ts` |
| Hanzi im Lesetext | ≥ 28 sp, mit Schriftgröße-Einstellung skalierbar | `hz()` |
| Kontrast Text/Hintergrund | ≥ 4,5 : 1 (große Schrift 3 : 1) | `src/ui/__tests__/contrast.test.ts` |
| Keine Emoji als Bedienelement | Icons aus `@expo/vector-icons` (MaterialCommunityIcons) | Review |
| Jede Unterseite | Kopfzeile mit Zurück-Knopf (≥ 48 dp) und Titel | `e2e/ux.spec.ts` |
| Leerzustand | Erklärung in einem Satz und eine nächste Aktion | Review |
| Schriftzeichen | immer Noto Serif SC (`Hz` oder `zh[500/700]`), nie die Systemschrift | `tools/check-font.mjs` prüft, dass jedes Zeichen in der Schrift ist |
| Keine Etiketten in Großbuchstaben, keine Aufzählungen mit „·“ | Sätze in normaler Schreibung | Review |

## Grundsätze

1. **Ein Bildschirm, eine Hauptsache.** Die wichtigste Aktion ist rot und groß, alles andere ruhiger.
2. **Nichts Wichtiges nur durch Gesten.** Langes Drücken oder Wischen nur als Abkürzung, nie als einziger Weg.
3. **Rückmeldung sofort:** Drücken federt sichtbar (Skalierung 0,97) und gibt leichte Haptik. Laden > 300 ms zeigt einen Zustand.
4. **Bewegung leise:** Einblenden 200–300 ms, Feder statt Ruck. Nichts blinkt, nichts lenkt vom Lesen ab.
5. **Ermutigen, nicht werten:** Keine roten Fehler, kein „0 Tage“. Zahlen nur, wenn sie freuen.
6. **Deutsch, kurz, du-Form.** Knöpfe sagen, was passiert („Vorlesen“, nicht „Play“).
7. **Abstände im 4-dp-Raster**, Ränder 20 dp, Karten-Radius 20 dp, Abstand zwischen Gruppen 24 dp.
8. **Dunkelmodus** mit denselben Regeln; Farben nur aus `useTheme().c`.
9. **Charakter aus der Sache: Lesepult und Siegel.** Papier, Tusche, Zinnoberrot. Schriftzeichen in Song-Schrift
   tragen die Optik. Das Siegel (印章) ist das Erkennungszeichen: jeder fertige Text bekommt eins (`Seal`), der
   Abschluss ist ein Stempel-Moment (`Stamp`, Feder plus kräftige Haptik). Mutig ist nur dieser eine Moment, der
   Rest bleibt ruhig.
10. **Nicht alles in Karten.** Eine Karte nur für eine echte Einheit (eine Lektion, eine Lese-Seite). Gleiche Kästen
    nebeneinander vermeiden, Kennzahlen lieber in einer Zeile mit Trennlinien.

## Bausteine (`src/ui/kit.tsx`)

`Screen`, `T` (Typo-Skala), `Hz` (Schriftzeichen), `Button` (primary, secondary, light; mit Icon), `Card`, `Chip`,
`ListItem`, `Segmented`, `EmptyState`, `Icon`, `Seal`, `Stamp`, `ProgressBar`, Feder über `PressableScale`. Neue Bildschirme nur aus diesen Bausteinen.

## Ablauf bei sichtbaren Änderungen

1. Vorher-Bilder (`node tools/screens.mjs vorher`), 2. umsetzen, 3. Nachher-Bilder, 4. `npm run e2e` (inkl. Messung),
5. Bilder im PR und an Elias, 6. erst dann nach `develop`.

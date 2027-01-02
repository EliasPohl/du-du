---
stand: 2027-01-01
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
| Doppeltipp | zählt überall als ein Tipp: zwei Tipps in 350 ms auf dieselbe Stelle (40 dp). Jeder Knopf bekommt das von `PressableScale`, Flächen und Wörter mit eigenem `onPress` nehmen `counts` oder `useTap` (`src/ui/tap.ts`) | `src/lib/__tests__/tap.test.ts`, `e2e/tippen.spec.ts` |
| Hauptaktion je Bildschirm | ≥ 56 dp hoch, volle Breite oder klar größer als alles andere | `e2e/ux.spec.ts` |
| Fließtext | ≥ 17 sp, Zeilenhöhe ≥ 1,4 | Typo-Skala in `src/ui/theme.ts` |
| Hanzi im Lesetext | ≥ 28 sp, mit Schriftgröße-Einstellung skalierbar | `hz()` |
| Kontrast Text/Hintergrund | ≥ 4,5 : 1 (große Schrift 3 : 1) | `src/ui/__tests__/contrast.test.ts` (Farben), `e2e/vorlesen.spec.ts` (jeder Bildschirm, hell) |
| Vorlesefunktion (TalkBack, VoiceOver) | Der Name einer Taste nennt alles, was auf ihr steht. Auswahl, Fortschritt und Ergebnis werden angesagt, Überschriften sind welche. Kein Element mit `accessible` ist höher als der Bildschirm, auch nicht bei doppelter Schrift (dafür gibt es `SpokenStop`), lange Texte stehen in Absätzen: Sonst springt TalkBack zurück oder bleibt hängen | `e2e/vorlesen.spec.ts` |
| Große Systemschrift (bis 200 %) | nichts abgeschnitten, kein Umbruch mitten im Wort. Ab 130 % steht untereinander, was sonst nebeneinander steht (`useLargeText`), Zeilenhöhe nur über `lineFor` | `e2e/schrift.spec.ts` |
| Keine Emoji als Bedienelement | Icons aus `@expo/vector-icons` (MaterialCommunityIcons) | Review |
| Laptop (Browser ab 1000 px) | Menü links, zwei Spalten, Hauptaktion bei 1366 × 650 ohne Scrollen, Leertaste = Hauptaktion (ADR 0009) | `e2e/laptop.spec.ts` |
| Jede Unterseite | Kopfzeile mit Zurück-Knopf (≥ 48 dp) und Titel | `e2e/ux.spec.ts` |
| Leerzustand | Erklärung in einem Satz und eine nächste Aktion | Review |
| Schriftzeichen | immer Noto Serif SC (`Hz` oder `zh[500/700]`), nie die Systemschrift | `tools/check-font.mjs` prüft, dass jedes Zeichen in der Schrift ist |
| Keine Etiketten in Großbuchstaben, keine Aufzählungen mit „·“ | Sätze in normaler Schreibung | Review |

## Grundsätze

1. **Ein Bildschirm, eine Hauptsache.** Die wichtigste Aktion ist rot und groß, alles andere ruhiger.
2. **Nichts Wichtiges nur durch Gesten.** Langes Drücken oder Wischen nur als Abkürzung, nie als einziger Weg. Beispiel: Zwischen den Tabs kann man wischen (ADR 0007), die Leiste zum Antippen bleibt.
3. **Rückmeldung sofort, aber dezent:** Drücken legt kurz eine Tönung von 6 % über die Fläche (Material 3: Zustandsebene), ohne Schrumpfen und ohne Vibration (Elias 18.12.: „komisches Vibrieren“). Auswahlfelder (`Segmented`, `ToggleBar`) tönen gar nicht, ihre Markierung ist die Rückmeldung. Haptik nur bei wichtigen Momenten: richtig, fertig, Siegel. Laden > 300 ms zeigt einen Zustand. Doppelt getippt zählt einmal (`PressableScale`), denn viele kennen vom Computer den Doppelklick.
4. **Bewegung leise:** Einblenden 200–300 ms (`Appear`, nie `entering`), Feder statt Ruck. Nichts blinkt, nichts lenkt vom Lesen ab.
   Sind am Handy die Animationen aus, fällt nur der Schmuck weg, nie der Inhalt: Die Strichfolge erscheint dann Strich für Strich, ohne Bewegung.
   Wechselt in einem `ScrollView` nur der Inhalt, steht die Seite danach wieder oben (`useFromTop`).
5. **Ermutigen, nicht werten:** Keine roten Fehler, kein „0 Tage“. Zahlen nur, wenn sie freuen. Ausnahme auf Wunsch von Elias (23.12.): Beim Nachsprechen steht unter jedem Zeichen eine Prozentzahl in Grün, Gelb oder Rot.
6. **Deutsch, kurz, du-Form.** Knöpfe sagen, was passiert („Vorlesen“, nicht „Play“).
7. **Abstände im 4-dp-Raster** mit Rhythmus: innerhalb einer Gruppe 6–12 dp, zwischen Gruppen 24 dp, Seitenrand 20 dp. Radien: Fläche 24, Knopf 18, Chip 16.
8. **Dunkelmodus** mit denselben Regeln; Farben nur aus `useTheme().c`: `red` für Schrift und Symbole, `redFill` für Flächen mit weißer Schrift. Unter „Ich“ wählbar: Automatisch (wie das Handy), Hell, Dunkel.
9. **Charakter aus der Sache: Lesepult und Siegel.** Papier, Tusche, Zinnoberrot. Schriftzeichen in Song-Schrift
   tragen die Optik. Das Siegel (印章) ist das Erkennungszeichen: jeder fertige Text bekommt eins (`Seal`), der
   Abschluss ist ein Stempel-Moment (`Stamp`, Feder plus kräftige Haptik). Mutig ist nur dieser eine Moment, der
   Rest bleibt ruhig.
10. **Nicht alles in Karten.** Eine Karte nur für eine echte Einheit (eine Lektion, eine Lese-Seite). Gleiche Kästen
    nebeneinander vermeiden, Kennzahlen lieber in einer Zeile mit Trennlinien.
11. **Flächen statt Ränder** (Material 3: tonale Flächen). Keine 1-px-Rahmen um Karten, Chips, Felder oder
    Auswahl. Trennlinien nur innerhalb einer Liste. Schatten nur für Dinge, die schweben: gewählte Option,
    Mikrofon, untere Leiste.
12. **Knöpfe flach**, 56 dp hoch, ohne Unterkante. Rot nur für die Hauptaktion; gewählte Filter in Tusche (dunkel).
13. **Bewegung zeigt, was sich ändert:** Auswahl gleitet kurz (200 ms, bremst aus, kein Nachfedern) und sofort beim Antippen (`Segmented`), Drücken tönt leicht. Was auf- und zuklappt und die Seite springen lässt, bekommt lieber eine eigene Seite („Ganzer Verlauf“).
14. **Werkzeuge in einer Zeile** (`ToggleBar`), nie umbrechende Chip-Reihen.
15. **Text-Knöpfe ohne Pfeil** (Elias 16.12.): „Weiter“, „Zurück“, „Los geht's“ sagen schon die Richtung. Symbole nur, wo sie Bedeutung tragen (Vorlesen, Mikrofon) oder ein Knopf ganz ohne Text auskommt (Zurück oben, Vor/Zurück beim Wiederholen). Listenzeilen behalten den Chevron als Hinweis, dass sie sich öffnen.
16. **Womit es weitergeht, ist immer im Bild:** Hauptknöpfe stehen fest unten (`BottomBar`), der Inhalt rollt darüber. Wie viel Platz bleibt, wird gemessen (`onLayout`), nie mit festen Abzügen geschätzt. Neue Bildschirme auf diesen Größen ansehen (ohne Systemleisten): 360 × 568, 412 × 846, 800 × 1280, 960 × 600. Das misst `e2e/groessen.spec.ts`. Fenster (`SheetFrame`) reichen auf Android bis hinter die Leiste des Handys, darum steht unten immer `useRoomBelow`. `e2e/leiste.spec.ts` prüft das mit drei Tasten (48 dp).

## Woran wir uns orientieren

| Quelle | Was wir übernehmen |
|---|---|
| [Material 3](https://m3.material.io/) | 48 dp Tippfläche, tonale Flächen, Navigationsleiste mit Markierung hinter dem Symbol, Segmented Buttons |
| [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/) | Klarheit, eine Hauptaktion, große Schrift muss funktionieren, gleitende Auswahl |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Kontrast 4,5 : 1, Zielgröße |
| Du Chinese, Things 3, Duolingo, Headspace | Lesen mit Wort-Antippen, Ruhe und Typografie, Feiern kleiner Erfolge, Wohlfühlfaktor |

## Bausteine (`src/ui/kit.tsx`)

`Screen`, `T` (Typo-Skala), `Hz` (Schriftzeichen), `Button` (primary, secondary, light; mit Icon), `Card`, `Chip`,
`ListItem`, `SwitchItem` (Zeile mit Schalter), `Segmented` (gleitend), `ToggleBar`, `EmptyState`, `BottomBar` (feste Leiste unten), `Icon`, `Seal`, `Stamp`, `ProgressBar`, `Announce` (sagt der Vorlesefunktion, was neu ist), `spoken()` (Name aus Titel und Untertitel), Feder über `PressableScale`. Neue Bildschirme nur aus diesen Bausteinen.

## Ablauf bei sichtbaren Änderungen

1. Vorher-Bilder (`node tools/screens.mjs vorher`), 2. umsetzen, 3. Nachher-Bilder, 4. `npm run e2e` (inkl. Messung),
5. Bilder im PR und an Elias, 6. erst dann nach `develop`.

---
titel: "App-Guidelines: visuelles Design für Apps und Web"
art: anleitung
stand: 2026-12-15
status: pruefen
ursprung: claude
heimat: Wissen
quelle: Brain, Wissen/wiki (Kopie, 16.12.2026)
kurz: "Visuelles Design auf Spitzenniveau: Typografie, Farbsystem, Raster, Design Tokens, Icons, Motion, Dunkelmodus, Responsive Web, Feinschliff."
sicherheit: allgemein
---

# Visuelles Design für Apps und Web

Teil von [app-guidelines](app-guidelines.md). Bedienung und Barrierefreiheit: [app-guidelines-ux-ui](app-guidelines-ux-ui.md). Eigener Charakter,
Referenzen und eigene Erfahrungen: [app-design-referenzen](app-design-referenzen.md).

## Reihenfolge beim Gestalten

1. **Haltung in drei Wörtern** festlegen (z. B. „ruhig, warm, ermutigend“). Jede Entscheidung wird daran gemessen.
2. **Inhalt zuerst:** echte Texte und Daten, nie Blindtext. Design aus dem Inhalt ableiten.
3. **Graustufen-Entwurf:** Hierarchie nur mit Größe, Gewicht und Abstand. Funktioniert es ohne Farbe, funktioniert
   es mit Farbe besser.
4. **Dann Farbe, Bilder, Bewegung** sparsam dazu.
5. **Feinschliff-Durchgang** (Abschnitt unten) als eigener Schritt, nicht „wenn Zeit bleibt“.
(Allgemein; Vorgehen wie in „Refactoring UI“ von Wathan/Schoger, refactoringui.com)

## Typografie

- **Höchstens zwei Schriftfamilien:** eine für Text, optional eine mit Charakter für Überschriften oder besondere
  Inhalte. Systemschrift ist eine gute Wahl, aber eine bewusst gewählte Schrift gibt Wiedererkennung. (Allgemein)
- **Feste Typo-Skala** mit wenigen Stufen (etwa 12, 14, 16, 20, 24, 32, 40), auf Android in sp, damit sie mit der
  Systemschrift wächst. Material 3 hat dafür die Rollen Display, Headline, Title, Body, Label. (Allgemein,
  m3.material.io/styles/typography)
- **Hierarchie über Gewicht und Farbe**, nicht nur über Größe: Nebeninformation in gedämpfter Textfarbe statt
  kleiner. (Allgemein)
- **Lesetext:** Zeilenlänge 45 bis 75 Zeichen, Zeilenhöhe 1,4 bis 1,6, Überschriften enger (1,1 bis 1,25). Lange
  Texte linksbündig, nie Blocksatz auf dem Handy. (Allgemein)
- Ziffern in Tabellen und Zählern als **Tabellenziffern** (gleich breit), damit nichts springt. (Allgemein)
- Web: flüssige Schriftgrößen mit `clamp()`, Schriften selbst hosten, `font-display: swap`, nur benötigte Schnitte
  laden. (Allgemein)

## Farbsystem

- **Rollen statt Farbwerte:** Hintergrund, Fläche, Fläche erhöht, Text, Text gedämpft, Rand, Akzent, Akzent-Text,
  Erfolg, Warnung, Fehler. Bildschirme kennen nur Rollen. Material 3 macht es so (primary, on-primary,
  surface-container …). (Allgemein, m3.material.io/styles/color)
- **Eine Akzentfarbe** für die Hauptaktion und den Markenmoment; der Rest neutral. Viel Farbe überall heißt: nichts
  fällt auf. (Allgemein)
- **Neutrale Töne leicht einfärben** (warmes oder kühles Grau passend zur Akzentfarbe) statt reinem Grau. Das wirkt
  sofort hochwertiger. (Allgemein)
- **Skalen mit festen Stufen**, z. B. 12 Stufen je Farbe wie bei Radix Colors, wo die Stufen 11 und 12 für Text
  vorgesehen sind. **Belegt:** radix-ui.com/colors. Skalen am besten in OKLCH bauen, weil dort gleiche Helligkeit
  auch gleich hell aussieht. (Allgemein)
- Kontrast jeder Text-Hintergrund-Paarung messen, als Test im Repo, nicht per Auge ([app-guidelines-ux-ui](app-guidelines-ux-ui.md)).

## Dunkelmodus

- Eigene Palette, nicht einfach invertiert. Kein reines Schwarz für Flächen, sondern sehr dunkles, leicht
  eingefärbtes Grau; kein reines Weiß für Text. (Allgemein; Material: m2.material.io/design/color/dark-theme)
- **Höhe über hellere Flächen** statt Schatten: Material 3 nutzt Flächenrollen mit abgestufter Helligkeit
  (surface-container-lowest bis -highest). (Allgemein, m3.material.io/styles/color/roles)
- Akzentfarben im Dunkeln etwas heller und weniger gesättigt; Bilder und Illustrationen prüfen. Beide Modi in jeder
  Bildschirmprüfung. (Allgemein)

## Raster, Abstand, Form

- **Abstands-Skala** in 4er-Schritten (4, 8, 12, 16, 24, 32, 48, 64). Großzügig beginnen und dann verringern ist
  leichter als umgekehrt. Zusammengehöriges enger, Getrenntes weiter (Nähe-Prinzip). (Allgemein)
- **Ränder sparsam:** Gruppen über Abstand und Flächenfarbe trennen statt über Linien überall. (Allgemein)
- **Radien aus einer Skala** (z. B. 8, 12, 16, 28 und voll rund), verschachtelt: innerer Radius = äußerer minus
  Innenabstand. (Allgemein)
- **Schatten** zweilagig (eine enge dunkle, eine weite weiche), Lichtquelle immer von oben. (Allgemein)
- Web: Inhaltsbreite begrenzen (Lesetext etwa 65 Zeichen, Seiten etwa 1200 px), Raster mit 4, 8 oder 12 Spalten.

## Design Tokens

- Farben, Abstände, Radien, Schrift, Schatten, Dauer und Kurven als **Tokens** in einer Quelle; App, Web und
  Entwürfe lesen daraus. Format: der stabile Standard der W3C Design Tokens Community Group, Version 2025.10
  (Oktober 2025). **Belegt:** designtokens.org/tr/2025.10
- Drei Ebenen: **Grundwerte** (rot-600) → **Bedeutung** (akzent, text-gedämpft) → optional **Baustein**
  (knopf-hintergrund). Bildschirme nutzen nur Bedeutungs-Tokens. (Allgemein)
- Ein Test prüft, dass außerhalb der Theme-Datei keine Farbwerte im Code stehen. (Allgemein)

## Icons und Bilder

- **Eine Icon-Familie**, eine Strichstärke, ein Raster (24 dp), z. B. Material Symbols, Lucide oder Phosphor.
  Icons ohne Text nur, wenn die Bedeutung eindeutig ist. (Allgemein)
- **App-Icon:** eine einfache, kräftige Form, auf 48 px erkennbar, Varianten für Android adaptiv und monochrom
  (Themen-Icons) und für iOS hell, dunkel und getönt. Apple verlangt bei Liquid Glass einfache, kräftige Ebenen.
  **Belegt:** developer.apple.com/documentation/TechnologyOverviews/liquid-glass
- Illustrationen und Bilder in einem Stil; lieber keine als gemischte Stockbilder. (Allgemein)

## Bewegung (Motion)

- Bewegung hat einen Zweck: Herkunft zeigen, Zustand bestätigen, Aufmerksamkeit lenken. Dauern aus Tokens (kurz
  100 bis 200 ms, mittel 250 bis 350 ms, Seitenwechsel bis etwa 500 ms). (Allgemein)
- **Federn (Springs) statt fester Kurven** für alles, was der Finger bewegt; sie lassen sich unterbrechen und wirken
  natürlich. Material 3 Expressive setzt verstärkt auf Formwandel und bewegungsgeführte Hinweise. **Belegt:**
  developer.android.com/design/ui/wear/guides/get-started/design-language; Springs: Allgemein.
- Alles bleibt bedienbar, während etwas animiert. Animation auf dem UI-Thread ([app-guidelines-technik](app-guidelines-technik.md)).
- „Bewegung reduzieren“ ersetzt Bewegung durch Überblenden. (Allgemein)

## Plattform-Sprache 2026

- **Android:** Material 3 Expressive (2025): mehr Farbe, Formen mit wechselnden Radien, Formwandel, ausdrucksstärkere
  Typografie mit variablen Schriftachsen. **Belegt:** Quelle oben.
- **iOS:** Liquid Glass (2025): Steuerung und Navigation als schwebende Glasebene über dem Inhalt; Farbe in
  Steuerelementen sparsam, damit der Inhalt durchscheint; Standardsymbole und vorhersehbare Positionen. **Belegt:**
  developer.apple.com/documentation/TechnologyOverviews/liquid-glass
- Eigene Markenoptik ist erlaubt, aber Navigation, Gesten und Systemflächen folgen der Plattform.

## Responsive Web

- Mobil zuerst entwerfen, Umbrüche nach Inhalt statt nach Gerätenamen; Container Queries für Bausteine. Testen bei
  360, 768, 1280 und 1920 px. (Allgemein)
- Core Web Vitals als Ziel: LCP unter 2,5 s, INP unter 200 ms, CLS unter 0,1 (web.dev/articles/vitals). (Allgemein)
- Hover nur als Zusatz, jede Funktion auch per Tastatur und Touch; sichtbarer Fokusrahmen. (Allgemein)

## Feinschliff-Durchgang (vor jedem Merge mit sichtbarer Änderung)

- [ ] Alle Abstände aus der Skala, Kanten bündig, nichts um 1 px versetzt.
- [ ] Keine Waisen (ein Wort allein in der letzten Zeile) in Überschriften; Texte nicht abgeschnitten.
- [ ] Gedrückt-, Fokus-, Deaktiviert- und Ladezustand jedes Bausteins vorhanden.
- [ ] Übergänge zwischen Bildschirmen und beim Erscheinen von Listen.
- [ ] Leerzustände mit Illustration oder freundlichem Text, nicht nur „Keine Daten“.
- [ ] Hell und dunkel, klein und groß, größte Systemschrift als Bildschirmfotos nebeneinander angesehen.
- [ ] Vergleich mit der stärksten Referenz-App aus [app-design-referenzen](app-design-referenzen.md): Wo wirkt sie besser, und warum?

Themen: #app-entwicklung #design #ui #typografie #farbe #design-tokens #motion

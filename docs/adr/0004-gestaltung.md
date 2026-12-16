# ADR 0004: Gestaltung

Stand: 16.12.2026, Status: angenommen

## Anlass
Wohlfühlfaktor und einfache Bedienung für einen Erwachsenen ohne App-Erfahrung mit Lern-Apps.

## Entscheidung
Papier-Hintergrund (#efe6da / #fffaf4), Chinesisch-Rot #b81f2d, Hanzi-Symbole als Tab-Icons (读 字 我), große Schrift
(einstellbar), ein großer Startknopf je Bildschirm, Hell- und Dunkelmodus aus `src/ui/theme.ts`. Icon: rotes Siegel 读.

Ergänzung 16.12.2026: Schrift Figtree (OFL) für lateinische Texte, Zeichen in der Systemschrift. Bedienelemente nur mit
Material Community Icons, nie Emoji. Bausteine nur aus `src/ui/kit.tsx`. Messbare Regeln stehen in
[wissen/gestaltung.md](../../wissen/gestaltung.md) (48 dp, Kontrast 4,5:1, Zurück-Knopf, Leerzustände). Mikrofon wird
angetippt statt gehalten.

Ergänzung 16.12.2026 (Elias: „sei kreativ und mach es wirklich perfekt“): Schriftzeichen in Noto Serif SC (Song-Stil,
OFL), auf die Zeichen der App verkleinert. Das Siegel ist das Erkennungszeichen: Fortschritt als Siegelbuch (ein
Siegel je Text), Abschluss als Stempel-Moment. Keine Etiketten in Großbuchstaben, keine „·“-Aufzählungen. Verworfen:
eigene Pinselschrift (zu schwer lesbar für Lernende), Kaiti-Stil (wirkt verspielt, kleine Größen unscharf).

Ergänzung 16.12.2026, Mittag (Elias: wirkt noch „nach KI“): Flächen statt Ränder, flache Knöpfe, gleitende Auswahl,
Tab-Markierung nach Material 3, gewählte Filter in Tusche. Rot nur für die Hauptaktion.

## Alternativen
Icons B (Sprechblase) und C (Pinselkreis) verworfen (Wahl von Elias).

## Folgen
Sichtbare Änderungen brauchen vorher ein Bild für Elias.

## Lessons Learned
- Die erste Fassung wirkte trotz grüner Tests „gevibed“ (Emoji, kleiner Zurück-Knopf, abgeschnittene Knöpfe). Seitdem
  gibt es Bildschirmfotos vor jedem PR und Tests für Knopfgrößen.

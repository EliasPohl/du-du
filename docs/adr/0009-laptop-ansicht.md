# ADR 0009: Laptop-Ansicht der Web-Version

Stand: 25.12.2026 · Status: angenommen (Issue #126)

## Anlass
Papa soll Dúdu auch am Laptop nutzen. Die Web-Version lief dort schon, aber als 720 px schmale Handy-Spalte: Tab-Leiste unten, Wort-Fenster über dem Text, Schreibfeld nur 220 px bei 650 px Fensterhöhe, keine Tastatur, „Mich anhören“ ohne Funktion.

## Entscheidung
- **Eine Web-Version, eine Adresse.** Die Aufteilung richtet sich nach der Fensterbreite (`src/lib/layout.ts`): ab 1000 px Menü links und zwei Spalten, ab 1180 px in der Lektion zusätzlich das Wort neben dem Text. Darunter wie auf dem Handy.
- **Nur im Browser.** In der App auf dem Handy bleibt alles gleich, auch quer.
- **Tastatur:** Leertaste ist die Hauptaktion (vorlesen, aufnehmen, aufdecken), Pfeile wechseln den Satz, 1 und 2 bewerten wie bei Anki. Bei den Fragen nach einer Geschichte wählen 1 bis 4 eine Antwort, und die Leertaste führt weiter (Issue #206). Auf der Seite mit dem Siegel tut sie nichts, damit niemand aus Versehen daran vorbeieilt. Kürzel schweigen beim Tippen und in Fenstern; ein mit Tab angesteuerter Knopf behält die Leertaste (`src/ui/layout.ts`).
- **Eigene Aufnahme:** `MediaRecorder` läuft neben der Spracherkennung (`src/lib/mic-recorder.web.ts`), nur in Chromium-Browsern am Rechner. Sie bleibt im Speicher des Browsers.
- **Empfohlener Browser: Google Chrome.** Firefox hat keine Spracherkennung ([caniuse](https://caniuse.com/speech-recognition)), Edge meldete 2026 monatelang Netzwerkfehler ([Microsoft-Forum](https://techcommunity.microsoft.com/discussions/edgeinsiderdiscussions/web-speech-api-not-working-in-edge-v-147/4514880)). Die Fehlertexte sagen das.

## Alternativen
- Eigene Desktop-App (Electron, Tauri): zweites Projekt mit Installation, bringt für Papa nichts zusätzlich.
- Handy-Spalte nur breiter ziehen: Zeilen zu lang, Wege mit der Maus weit.

## Folgen
- Der Lernstand liegt je Browser (localStorage). Handy und Laptop gleichen sich nicht ab.
- Die Web-Version braucht Internet, die Spracherkennung läuft beim Anbieter des Browsers.
- Neue Bildschirme brauchen auch ein Bild bei 1366 × 650 und einen Test in `e2e/laptop.spec.ts`.

## Lessons Learned
- Siehe [lessons-learned.md](../../wissen/lessons-learned.md), Eintrag vom 25.12.

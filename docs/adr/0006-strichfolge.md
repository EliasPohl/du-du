# ADR 0006: Strichfolge der Schriftzeichen

Stand: 16.12.2026 · Status: angenommen

## Anlass
Elias wünscht sich durchgehend die Best Practices der Marktführer. Pleco, HelloChinese, Skritter und Du Chinese
zeigen zu jedem Zeichen die Strichfolge als Animation. Wer Chinesisch lesen lernt, merkt sich Zeichen leichter,
wenn er sieht, wie sie entstehen.

## Entscheidung
- Daten: [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) in der Fassung `hanzi-writer-data` 2.0.1
  (Arphic Public License, Lizenztext liegt bei `assets/strokes/ARPHICPL.TXT`).
- `tools/build-strokes.mjs` nimmt nur die Zeichen der App (Wortliste und Texte, 1.812 Zeichen), verkleinert die
  Pfade und verteilt sie nach Codepunkt auf 32 Dateien `assets/strokes/bNN.hzs` (zusammen 3,7 MB, gepackt kleiner).
  Die App liest beim ersten Antippen nur die eine passende Datei und merkt sie sich.
- Zeichnen wie hanzi-writer: Umriss als ClipPath, darin läuft eine dicke Linie entlang der Mittellinie
  (`strokeDashoffset`). Am Ende jedes Strichs liegt der echte Umriss darüber, damit keine Lücken bleiben.
- Ein einziger Reanimated-Zeitwert treibt alle Striche; gerechnet wird auf dem UI-Thread, React rendert nicht pro Bild.
- Ruhiges Tempo: 320 bis 900 ms je Strich, 350 ms Pause.
- Sind am Handy die Animationen aus („Bewegung reduzieren“), erscheinen die Striche im selben Tempo nacheinander, jeder ganz und ohne
  gezogen zu werden. Bis zum 1.1.2027 stand das Zeichen dann sofort fertig da: Die Reihenfolge war nirgends zu sehen und der Knopf zum
  Wiederholen tat nichts.
- Ort: im Wort-Fenster der Lektion und neu auch in der Wortliste (Tippen öffnet das Wort-Fenster und spielt das Wort ab).

## Alternativen
- `hanzi-writer` direkt: braucht DOM und läuft nicht in React Native.
- Alle 9.500 Zeichen mitliefern: rund 30 MB, für die App unnötig.
- Eine große Datei: müsste bei jedem Öffnen ganz gelesen werden, schlecht für schwache Handys.
- Eigene SVG-Masken statt ClipPath: auf Android langsamer.

## Folgen
- `react-native-svg` und `expo-file-system` sind neue Abhängigkeiten (nativ, also neuer Build nötig).
- `npm run content:check` baut die Strichdaten neu und schlägt fehl, wenn sie nicht zum Wortschatz passen.
- Neue Wörter mit neuen Zeichen brauchen `node tools/build-strokes.mjs`.

## Lessons Learned
- Make Me a Hanzi speichert y nach oben (Raster 1024, Grundlinie 900). Darum `translate(0,900) scale(1,-1)`.
- Mittellinien erreichen die Strichenden nicht immer; der echte Umriss am Strichende schließt die Lücke.

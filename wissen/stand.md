---
stand: 2026-12-16
sicherheit: belegt
---

# Stand

**Stand 16.12.2026, 12 Uhr** (Belegt, geprüft mit `npm run check` und `npm run e2e`)

## Fertig
- Alle Bildschirme: Einstieg mit HSK-Stufe, Lesen (Pinyin in drei Stufen, Vorlesen langsam und normal, Wortkarte),
  Nachsprechen mit Bewertung pro Silbe, Quiz, Wörterliste nach Stufe und Thema, Wiederholen (FSRS, zwei Knöpfe),
  Stand und Einstellungen.
- 5.363 HSK-Wörter (HSK 3.0, Stufe 1–6), 5.163 davon mit deutscher Bedeutung, 14 Themenfelder.
- 50 Lesetexte „Familie Wang“: HSK 1 bis 5 je 10. Mehrdeutige Zeichen mit fester Lesart (`种|zhòng`). Pinyin je Wort aus dem Wörterbuch, Sandhi für 一 und 不, Partikeln neutral.
- Vorlese-Stimme: alle Sätze (normal und langsam) und 659 Wörter als Aufnahme, Frau (57) oder Mann (60) wählbar, Opus (Kokoro, `tools/audio/`), Handy-Stimme nur als Rückfall. (ADR 0005)
- Größe: APK vorher 112 MB, jetzt 51,0 MB (Build 43dca45a, 16.12., mit Strichfolge und HSK 5); nur ARM-Bibliotheken, gepackt (ADR 0001). Messen: Workflow „APK-Größe messen“. Seit #51 nur noch normale Aufnahmen (langsam = Abspieltempo), jeder neue Text kostet etwa 0,15 MB Audio für beide Stimmen.
- Strichfolge für alle 1.812 Zeichen der App im Wort-Fenster (Lektion und Wortliste), offline. (ADR 0006)
- Web-Vorschau für iPhone-Tester auf GitHub Pages (https://eliaspohl.github.io/du-du/, Workflow „Web-Vorschau“) mit Feedback-Bildschirm (Text, Diktat, Teilen oder GitHub-Issue), auch unter „Stand“.
- Kurze Einführung (4 Seiten) nach der Stufenwahl, unter „Stand“ wieder aufrufbar.
- Mitlesen beim Vorlesen: Zeitmarken je Wort aus den Aufnahmen (ADR 0005, Nachtrag).
- Icon „rotes Siegel 读“, Startbildschirm.
- Neue Oberfläche nach `wissen/gestaltung.md`: Symbole, Figtree, 48-dp-Knöpfe, Zurück-Knopf, Leerzustände, Dunkelmodus.
- Eigener Charakter: Schriftzeichen in Noto Serif SC, Siegelbuch auf der Startseite, Stempel beim Abschluss.
- Ruhige Oberfläche nach Material 3: Flächen statt Ränder, flache Knöpfe, gleitende Auswahl, Werkzeugzeile in der Lektion.
- Prüfungen: Lint, Typen, 64 Unit-Tests mit Mindestabdeckung, Inhaltsprüfung, Wissensprüfung, Android-Bundle,
  18 Playwright-Tests (davon 10 für Knopfgrößen und Zurück-Knopf). GitHub Actions, Pre-Push-Hook.

## Nächste Schritte
1. Elias: Siegel-Gestaltung auf dem Handy ansehen (neuer Preview-Build).
2. Bestätigte Gestaltung in `wissen/guidelines/app-design-referenzen.md` und im Brain unter „Was funktioniert hat“ eintragen.
3. Aufnahmen auch für alle Wörter der Wortliste (Größenbudget beachten); HSK 6; erster Handy-Test abwarten.
4. Strichfolge auf echtem Android-Handy prüfen (ClipPath mit Transform).
5. Test auf Papas Handy, fertige APK bis 23.12.

## Offen
- HSK-Niveau des Vaters und sein Handy-Modell.

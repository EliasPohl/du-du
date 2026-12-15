# Änderungen

Format nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/). Gruppen: Neu, Geändert, Behoben, Entfernt
(für Anwender sichtbar) und Intern. Versionsnummern vergibt Elias beim Release.

## Unveröffentlicht

### Neu
- **Lesen nach Stufe:** HSK-Stufe wählen, passender Text der Serie „Familie Wang“, Pinyin in drei Stufen, Vorlesen langsam oder normal, Wort antippen für Bedeutung. (ADR 0002)
- **Nachsprechen:** Satz sprechen, Bewertung pro Silbe mit freundlicher Rückmeldung, eigene Aufnahme anhören, kleines Quiz am Ende. (ADR 0003)
- **Wörter:** 5.363 HSK-Wörter mit deutscher Bedeutung, nach Stufe und 14 Themen, Suche und Merken.
- **Wiederholen:** gemerkte Wörter mit zwei Knöpfen, geplant nach FSRS. (ADR 0003)
- **Icon und Startbildschirm:** rotes Siegel mit 读. (ADR 0004)

### Intern
- **Prüfungen:** Lint, Typprüfung, Unit-Tests mit Mindestabdeckung, Inhaltsprüfung, Android-Bundle, Bildschirm-Tests mit Playwright; GitHub Actions und Pre-Push-Hook.
- **Arbeitsweise für Agenten:** AGENTS.md als Landkarte, Wissen in `wissen/`, ADRs, Vorlagen für Issue, PR und ADR, Hooks für Claude Code.
- **Release-Skript:** baut `release/<Version>` nur aus der Positivliste der Produktdateien; Test stellt sicher, dass Produktcode keine Entwicklungsdateien lädt.

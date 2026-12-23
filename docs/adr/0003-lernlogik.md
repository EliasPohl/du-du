# ADR 0003: Lernlogik: FSRS und Bewertung pro Silbe

Stand: 15.12.2026 · Status: angenommen

## Anlass
Gelerntes soll bleiben, Nachsprechen soll ermutigen statt entmutigen.

## Entscheidung
- Wiederholen mit FSRS-6 (ts-fsrs, Ziel-Behaltensrate 0,9), nur zwei Knöpfe „Nochmal“ und „Gewusst“.
- Wort gilt als „bekannt“ ab Stabilität ≥ 21 Tage.
- Aussprache: Spracherkennung zh-CN, Abgleich auf Silbenebene (Levenshtein, ohne Töne), Töne getrennt bewertet,
  neutraler Ton nachsichtig. Rückmeldung in Worten, keine roten Fehler.

### Nachtrag 23.12.2026: Prozent je Zeichen
Unter jedem Zeichen steht eine Prozentzahl in der Farbe des Befunds (Elias: Rot, Gelb, Grün sind gut); die Legende
entfällt. „Keine roten Fehler“ gilt damit für diese Zeichen nicht mehr. Die Zahl hat nur vier Stufen:

| Wert | Bedeutung |
|---|---|
| 100 % | Zeichen oder Silbe samt Ton so erkannt |
| 50 % | Silbe richtig, Ton anders |
| 25 % | andere Silbe, aber Anlaut oder Auslaut stimmt |
| 0 % | ganz andere Silbe (rot) oder nicht gehört (grau) |

Der Gesamtwert ist der Durchschnitt der Zeichen. Feinere Werte wären erfunden: Wir bekommen nur den erkannten Text.
Die Sicherheit je Wort ist auf Android laut `expo-speech-recognition` nicht verfügbar (−1) und sagt ohnehin, wie sicher
sich die Erkennung ist, nicht wie gut die Aussprache war. 100 % heißt also „das Handy hat dich verstanden“. Die
Erkennung kennt den Zielsatz (`contextualStrings`) und kann kleine Tonfehler überhören (Vermutung).

## Alternativen
- SM-2 (Anki alt): schlechtere Planung als FSRS (Allgemein).
- Vier Bewertungsknöpfe: mehr Entscheidungen für Einsteiger.

## Folgen
Bewertung hängt an der Qualität der Spracherkennung des Handys (Vermutung; auf dem echten Gerät prüfen).

## Lessons Learned
–

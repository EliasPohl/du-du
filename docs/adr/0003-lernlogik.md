# ADR 0003: Lernlogik: FSRS und Bewertung pro Silbe

Stand: 15.12.2026 · Status: angenommen

## Anlass
Gelerntes soll bleiben, Nachsprechen soll ermutigen statt entmutigen.

## Entscheidung
- Wiederholen mit FSRS-6 (ts-fsrs, Ziel-Behaltensrate 0,9), nur zwei Knöpfe „Nochmal“ und „Gewusst“.
- Wort gilt als „bekannt“ ab Stabilität ≥ 21 Tage.
- Aussprache: Spracherkennung zh-CN, Abgleich auf Silbenebene (Levenshtein, ohne Töne), Töne getrennt bewertet,
  neutraler Ton nachsichtig. Rückmeldung in Worten, keine roten Fehler.

## Alternativen
- SM-2 (Anki alt): schlechtere Planung als FSRS (Allgemein).
- Vier Bewertungsknöpfe: mehr Entscheidungen für Einsteiger.

## Folgen
Bewertung hängt an der Qualität der Spracherkennung des Handys (Vermutung; auf dem echten Gerät prüfen).

## Lessons Learned
–

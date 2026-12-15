---
stand: 2026-12-16
sicherheit: belegt
---

# Stand

**Stand 16.12.2026, 0 Uhr** (Belegt, geprüft mit `npm run check` und `npm run e2e`)

## Fertig
- Alle Bildschirme: Einstieg mit HSK-Stufe, Lesen (Pinyin in drei Stufen, Vorlesen langsam und normal, Wortkarte),
  Nachsprechen mit Bewertung pro Silbe, Quiz, Wörterliste nach Stufe und Thema, Wiederholen (FSRS, zwei Knöpfe),
  Stand und Einstellungen.
- 5.363 HSK-Wörter (HSK 3.0, Stufe 1–6), 5.163 davon mit deutscher Bedeutung, 14 Themenfelder.
- 30 Lesetexte „Familie Wang“: HSK 1, 2 und 3 je 10. Pinyin je Wort aus dem Wörterbuch, Sandhi für 一 und 不, Partikeln neutral.
- Icon „rotes Siegel 读“, Startbildschirm.
- Prüfungen: Lint, Typen, 23 Unit-Tests mit Mindestabdeckung, Inhaltsprüfung, Wissensprüfung, Android-Bundle,
  6 Playwright-Tests. GitHub Actions, Pre-Push-Hook.

## Nächste Schritte
1. Elias: Repo-Einstellungen (Standardbranch `develop`, nur Squash, Branches automatisch löschen), GitHub-Billing
   prüfen, falls Actions weiter nicht starten.
2. Elias + Agent: Expo-Konto, `eas init`, erster Development Build auf einem Android-Handy (Spracherkennung testen).
3. Mehr Texte: HSK 4 beginnen; erster Handy-Test abwarten.
4. Natürliche Stimme: Audio vorab erzeugen (ADR folgt).
5. Test auf Papas Handy, fertige APK bis 23.12.

## Offen
- HSK-Niveau des Vaters und sein Handy-Modell.

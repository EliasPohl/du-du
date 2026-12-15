# ADR 0002: Lerninhalte vorab bauen und prüfen

Stand: 15.12.2026 · Status: angenommen

## Anlass
Der Vater wünscht Texte aus den Vokabellisten seiner HSK-Stufe. Ohne Server und Login muss alles offline gehen.

## Entscheidung
Vokabeln (complete-hsk-vocabulary, MIT; Deutsch aus HanDeDict, CC BY-SA 2.0) und Texte werden mit Node-Skripten in
`tools/` zu `assets/data/*.json` gebaut. Texte werden vorab geschrieben (Serie „Familie Wang“) und automatisch
geprüft: mindestens 90 % bekannte Wörter bis zur Stufe, Pinyin mit Tonsandhi (pinyin-pro). Die App wählt den nächsten
Text aus dieser Bank (`src/lib/textbank.ts`).

## Alternativen
- Texte live per KI erzeugen: braucht Netz, Schlüssel und Kosten, Qualität schwankt.
- Nur Wortlisten: kein Lesen im Zusammenhang.

## Folgen
- Neue Texte brauchen einen Build-Schritt (`npm run content`), CI prüft, dass er gelaufen ist.
- CC BY-SA verlangt Namensnennung (README).

## Lessons Learned
Siehe Eintrag zu Wörterbuchbedeutungen in [wissen/lessons-learned.md](../../wissen/lessons-learned.md).

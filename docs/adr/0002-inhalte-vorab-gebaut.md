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

## Nachtrag 28.12.2026: Bedeutung und Aufnahme je Lesart
Die Wortliste hat je Wort eine Lesart. Im Satz gilt oft eine andere (一只 zhī 猫, 长 zhǎng 高). Die App zeigte dort trotzdem die
Bedeutung der Liste. Jetzt nennt `tools/lesarten.txt` die Bedeutung je Lesart, und `build-texts.mjs` bricht ab, wenn eine
Lesart ohne Eintrag vorkommt. So fällt auch eine falsch geratene Lesart auf (铺 pù statt pū). Jede zweite Lesart hat eine
eigene Aufnahme mit dem Schlüssel `只|zhī` in der Sammeldatei. Lesarten der Quelle, die nicht zur Bedeutung passen
(东西 dōng xī „Ost und West“), berichtigt `FIX_PINYIN` in `build-vocab.mjs`; deutsche Bedeutungen werden jetzt mit Ton
zugeordnet (降 jiàng „sinken“, nicht xiáng „sich ergeben“). Verworfen: die Erklärung je Text (`glossary`), denn sie macht
ein bekanntes Zeichen zum neuen Wort der Lektion.

## Nachtrag 1.1.2027: Jede Bedeutung steht im eigenen Verzeichnis
178 der 5.363 Wörter standen nicht in HanDeDict, die App zeigte sie auf Englisch. Bei vielen anderen nannte das Wörterbuch
zuerst etwas Seltenes, Derbes oder ein Kürzel. Darum steht jetzt jedes Wort mit einer kurzen deutschen Bedeutung in
`tools/de-overrides.json`, die übliche zuerst (#174). HanDeDict bleibt die Grundlage und der Rückfall für neue Wörter, seine
Lizenz gilt weiter. `tools/__tests__/vocab.test.mjs` wird rot, wenn eine Bedeutung fehlt, zu lang ist oder ein Kürzel enthält.

## Lessons Learned
Siehe Eintrag zu Wörterbuchbedeutungen in [wissen/lessons-learned.md](../../wissen/lessons-learned.md).

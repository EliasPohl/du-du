# Dúdu 读读

Chinesisch lesen, hören und nachsprechen. Jeden Tag ein kurzer Text auf dem eigenen HSK-Niveau.
Kostenlos, ohne Konto, offline, Open Source (MIT).

## Was die App kann

- **Lesen:** Lesetexte pro HSK-Stufe (HSK 3.0), als Fortsetzungsgeschichte um Familie Wang. Pinyin über jedem Wort
  (immer, nur neue Wörter oder aus), deutsche Übersetzung pro Satz zum Aufklappen.
- **Wort antippen:** Pinyin, Bedeutung, HSK-Stufe, Themenfeld, Vorlesen, Merken. Angetippte Wörter wandern
  automatisch in die Wiederholung.
- **Vorlesen:** Satz für Satz mit Hervorhebung, langsam oder normal (Sprachausgabe des Handys, zh-CN).
- **Nachsprechen:** Mikrofon antippen und sprechen. Unter jedem Zeichen steht in Prozent, wie gut es getroffen wurde
  (grün, gelb, rot), dazu „Mich anhören“ zum Vergleich mit dem Original.
- **Verstehen:** Zwei kurze Fragen zu jedem Text.
- **Wiederholen:** FSRS-6 (ts-fsrs) mit zwei Knöpfen „Gewusst“ und „Nochmal“, mit Beispielsatz aus dem Text.
- **Wörter:** Alle 5.363 Wörter von HSK 1–6, filterbar nach Stufe und Themenfeld, Suche nach Zeichen, Pinyin
  ohne Töne oder Bedeutung.
- **Stand:** Lernserie, Tagesziel, Schriftgröße, Vorlese-Tempo.

## Entwickeln

```bash
npm install
npm test            # Logik-Tests (vitest)
npm run typecheck
npm run content     # Vokabeln und Texte neu bauen (tools/)
npm run icons       # App-Icons aus tools/make-icons.mjs erzeugen
npx expo start      # braucht einen Development Build wegen der Spracherkennung
```

Die Spracherkennung (`expo-speech-recognition`) läuft nicht in Expo Go. Einmalig einen Development Build bauen:

```bash
npx eas-cli@latest login
npx eas-cli@latest init          # verknüpft das Projekt, trägt die projectId ein
npx eas-cli@latest build -p android --profile development
```

### APK für das Handy

```bash
npx eas-cli@latest build -p android --profile preview      # signierte APK zum Installieren
npx eas-cli@latest update --channel preview -m "…"         # spätere Updates ohne neue APK
```

Ohne Expo-Kontingent (der kostenlose Plan hat nur wenige Android-Builds im Monat): Workflow
„Android-APK (auf GitHub gebaut)“ starten. Er baut mit `eas build --local` auf dem GitHub-Rechner, nutzt denselben
Schlüssel und legt die APK als Release zum Herunterladen ab.

## Inhalte

- `tools/build-vocab.mjs` baut `assets/data/vocab.json` aus
  [complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary) (MIT) und ordnet jedem Wort
  Themenfelder zu (`tools/themes.mjs`).
- `tools/texts-src/*.json` sind die Lesetexte (Wörter durch Leerzeichen getrennt). `tools/build-texts.mjs` erzeugt
  Pinyin mit Ton-Sandhi (pinyin-pro) und prüft, dass mindestens 90 % der Wörter bis zur Stufe des Textes bekannt
  sind. Kulturwörter außerhalb der Liste stehen mit deutscher Erklärung im Feld `glossary`.

## Datenschutz

Keine Konten, keine Analyse, kein Tracking. Fortschritt liegt nur auf dem Gerät. Beim Nachsprechen nutzt die App
die Spracherkennung des Handys (bei Google-Geräten ggf. online).

## Lizenzen

In der App stehen alle Quellen samt Lizenztexten unter „Ich“ → „Quellen und Lizenzen“ (`src/lib/licenses.ts`).

Code: MIT. Vokabeln: complete-hsk-vocabulary (MIT), englische Bedeutungen aus CC-CEDICT (CC BY-SA 4.0), deutsche
Bedeutungen aus [HanDeDict](https://github.com/gugray/HanDeDict) (CC BY-SA 2.0). `assets/data/vocab.json` steht deshalb
unter CC BY-SA.
Vorlese-Stimme: Aufnahmen erzeugt mit [Kokoro v1.1-zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) (Apache 2.0) über [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) (Apache 2.0), offline und vorab (`tools/audio/`). Fehlt eine Aufnahme, liest die Stimme des Handys.
Strichfolge: [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) über [hanzi-writer-data](https://github.com/chanind/hanzi-writer-data), Arphic Public License (`assets/strokes/ARPHICPL.TXT`), nur die Zeichen der App (`tools/build-strokes.mjs`).

Schriften (SIL Open Font License, `assets/fonts/OFL.txt`): Figtree für lateinische Texte, um acht Pinyin-Buchstaben ergänzt (`tools/add-pinyin-letters.py`), Noto Serif SC für Schriftzeichen, verkleinert auf die Zeichen der App (`tools/subset-hanzi-font.py`, geprüft mit `tools/check-font.mjs`). Das Icon nutzt ebenfalls Noto Serif SC.

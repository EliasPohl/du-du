# ADR 0005: Vorlese-Stimme als mitgelieferte Aufnahmen

Stand: 16.12.2026 (ergänzt: zwei Stimmen, Opus) · Status: angenommen

## Anlass
Bisher las die Stimme des Handys (expo-speech). Sie klingt je nach Gerät sehr unterschiedlich, oft roboterhaft, und manche Android-Handys haben gar keine gute chinesische Stimme. Für eine Lese-App ist die Stimme das Vorbild beim Nachsprechen, sie muss natürlich und verlässlich sein.

## Entscheidung
- Alle Sätze der Lesetexte (normal und langsam) und alle Wörter aus den Texten werden vorab mit **Kokoro v1.1-zh** (Apache 2.0) über sherpa-onnx erzeugt und als Opus (20 kbit/s, mono, .ogg) mitgeliefert. Zwei Stimmen zur Wahl: Frau (57, Standard) und Mann (60), Wunsch von Elias. Anfangs AAC 32 kbit/s; Opus ist für Sprache gut halb so groß bei gleicher Verständlichkeit.
- Die Lesart kommt aus unseren Daten: `tools/audio/phones.py` vergleicht Kokoros Wörterbuch mit unserem Pinyin und erzwingt bei Abweichung unsere Lesart (种 zhòng, 长 cháng, 银行 háng, 只 zhī …).
- Langsam ist eine eigene Aufnahme (Tempo 0,7). Die Einstellung „Sehr / Mittel / Etwas“ ändert nur noch leicht die Abspielgeschwindigkeit (0,71 / 1 / 1,21).
- Fehlt eine Aufnahme (z. B. Wörter aus der Wortliste, die in keinem Text vorkommen), liest weiter die Handy-Stimme.
- `tools/check-audio.mjs` prüft in content:check ohne Modell, dass jede Aufnahme zum aktuellen Text und Pinyin passt (Hash).
- `make-audio.py --verify` hört jede Aufnahme mit einer Spracherkennung (Paraformer) gegen und meldet Auffälliges.

## Alternativen
- Cloud-Stimmen (Azure, Google): sehr gut, aber Kosten, Schlüssel und Netz nötig; passt nicht zu „kostenlos, offline, kein Login“.
- MeloTTS (MIT): ebenfalls gut verständlich, aber weniger Stimmen und schwerer zu steuern.
- Stimme im Handy rechnen lassen: Modell über 300 MB, zu groß und zu langsam.

## Folgen
- Audio für beide Stimmen zusammen rund 18 MB. Metro kennt .ogg nicht von sich aus, darum `metro.config.js`.
- Neue oder geänderte Texte brauchen einen Lauf von `tools/audio/make-audio.py` (je Stimme rund 40 Minuten für alles, sonst nur das Geänderte; `--voice f` und `--voice m` parallel). CI merkt, wenn er vergessen wurde.

## Lessons Learned
- Kokoros Wörterbuch kennt Sandhi schon (你好 = ni2 hao3), unsere Prüfung muss das tolerieren.
- Einzelne Zeichen mit mehreren Lesarten sind die Fehlerquelle, nicht die Stimme selbst.

## Nachtrag 16.12.2026: Mitlesen
- Wunsch von Elias: beim Vorlesen sehen, welches Wort gerade gesprochen wird.
- `tools/audio/make-timing.py` lässt jede Satzaufnahme von einer Spracherkennung mit Zeitstempeln hören
  (Paraformer zh 2023-09-14, sherpa-onnx, nur Werkzeug, nicht in der App). Ihre Zeichen werden mit dem
  bekannten Text abgeglichen, Lücken gleichmäßig aufgefüllt. Ergebnis: Startzeit je Wort, normal und langsam,
  je Stimme, in `src/lib/audio-timing.ts` (rund 80 KB).
- Die App fragt die Abspielposition alle 80 ms ab und hebt das Wort weich hervor (`SpokenMark`).
- `tools/check-audio.mjs` prüft, dass die Zeitmarken zu den aktuellen Aufnahmen passen.
- Alternative verworfen: Zeit nur nach Silbenzahl verteilen. Pausen an Satzzeichen machen das ungenau.

## Nachtrag 16.12.2026: „Langsam“ per Abspieltempo
- **Anlass:** Die langsamen Aufnahmen (Kokoro, Tempo 0,7) waren 55 % des Satz-Audios. Mit 20 Texten je Stufe wäre die APK über 60 MB gewachsen.
- **Messung:** 60 zufällige Sätze je Stimme, Spracherkennung paraformer-zh, Fehler je Zeichen. Normal 1,6 / 1,7 %, eigene langsame Aufnahme 7,6 / 9,6 %, normale Aufnahme mit Tonhöhenkorrektur auf 0,65 gedehnt 1,6 / 1,4 %, auf 0,75 gedehnt 1,8 / 1,3 % (Frau / Mann). Kokoro wird bei langsamem Tempo undeutlicher; Dehnen beim Abspielen nicht.
- **Entscheidung:** Nur noch eine Aufnahme je Satz. „Langsam“ spielt sie mit `playbackRate` = Einstellung (0,5 / 0,7 / 0,85) und `shouldCorrectPitch` ab (Android: Media3 mit Sonic, Web: `preservesPitch`). Wie Du Chinese und Pleco, die Tempo ebenfalls über das Abspielen regeln.
- **Folgen:** rund 11 MB weniger bei 70 Texten, jeder neue Text kostet nur noch etwa 0,15 MB. Mitlesen nutzt die Zeitmarken der normalen Aufnahme: Sie sind Positionen in der Datei und gelten bei jedem Tempo. `audio-timing.ts` halb so groß.
- **Offen:** Klang der Dehnung auf einem echten Android-Gerät anhören.

## Nachtrag 16.12.2026: Wort-Aufnahmen als eine Datei je Stimme
- **Anlass:** Jede Wort-Aufnahme war ein eigenes Modul im Hermes-Bundle (rund 285 Byte je Eintrag, 0,52 MB für 1.053 Wörter je Stimme). Mit 20 Texten je Stufe hätte das Bundle das Budget von 7 MB gerissen.
- **Entscheidung:** `make-audio.py` legt die einzelnen Wort-Aufnahmen zusätzlich zu einer Datei `words.ogg` je Stimme zusammen (Opus, gleiche Bitrate, 250 ms Stille vor und nach jedem Wort). `WORD_AT` kennt Anfang und Ende jedes Worts. Die App springt an den Anfang, spielt und hält am Ende an. Das ist das übliche Audio-Sprite-Verfahren von Spielen und Lern-Apps.
- **Folgen:** Bundle 6,32 statt 6,83 MB, neue Wörter kosten im Bundle fast nichts mehr. Die Einzeldateien bleiben nur als Zwischenstand im Werkzeug (Cache). `check-audio.mjs` prüft, dass die Datei zu den aktuellen Wörtern passt (Schlüssel aus Bitrate, Abstand und Hash jeder Aufnahme), `tools/sprite-data.test.mjs`, dass sich keine Bereiche überlappen.
- **Offen:** Genauigkeit des Springens auf einem echten Android-Gerät prüfen (Opus-Seek, Abstand 250 ms als Puffer).

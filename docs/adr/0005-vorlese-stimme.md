# ADR 0005: Vorlese-Stimme als mitgelieferte Aufnahmen

Stand: 16.12.2026 · Status: angenommen

## Anlass
Bisher las die Stimme des Handys (expo-speech). Sie klingt je nach Gerät sehr unterschiedlich, oft roboterhaft, und manche Android-Handys haben gar keine gute chinesische Stimme. Für eine Lese-App ist die Stimme das Vorbild beim Nachsprechen, sie muss natürlich und verlässlich sein.

## Entscheidung
- Alle Sätze der Lesetexte (normal und langsam) und alle Wörter aus den Texten werden vorab mit **Kokoro v1.1-zh** (Apache 2.0) über sherpa-onnx erzeugt und als AAC (32 kbit/s, mono) mitgeliefert. Stimme 57, ruhige Frauenstimme.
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
- App wird etwa 10 MB größer.
- Neue oder geänderte Texte brauchen einen Lauf von `tools/audio/make-audio.py` (rund 20 Minuten für alles, sonst nur das Geänderte). CI merkt, wenn er vergessen wurde.

## Lessons Learned
- Kokoros Wörterbuch kennt Sandhi schon (你好 = ni2 hao3), unsere Prüfung muss das tolerieren.
- Einzelne Zeichen mit mehreren Lesarten sind die Fehlerquelle, nicht die Stimme selbst.

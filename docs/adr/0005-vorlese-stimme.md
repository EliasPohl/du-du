# ADR 0005: Vorlese-Stimme als mitgelieferte Aufnahmen

Stand: 16.12.2026 (ergänzt: zwei Stimmen, Opus) · Status: angenommen

## Anlass
Bisher las die Stimme des Handys (expo-speech). Sie klingt je nach Gerät sehr unterschiedlich, oft roboterhaft, und manche Android-Handys haben gar keine gute chinesische Stimme. Für eine Lese-App ist die Stimme das Vorbild beim Nachsprechen, sie muss natürlich und verlässlich sein.

## Entscheidung
- Alle Sätze der Lesetexte (normal und langsam) und alle Wörter aus den Texten werden vorab mit **Kokoro v1.1-zh** (Apache 2.0) über sherpa-onnx erzeugt und als Opus (20 kbit/s, mono, .ogg) mitgeliefert. Zwei Stimmen zur Wahl: Frau (57, Standard) und Mann (60), Wunsch von Elias. Anfangs AAC 32 kbit/s; Opus ist für Sprache gut halb so groß bei gleicher Verständlichkeit.
- Die Lesart kommt aus unseren Daten: `tools/audio/phones.py` legt jede Silbe nach unserem Pinyin fest (种 zhòng, 长 cháng, 银行 háng, 只 zhī …), seit dem 29.12. auch jeden leichten Ton und jeden Tonwechsel (Nachtrag „Genau unsere Lautschrift“).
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
- Kokoros Wörterbuch kennt den Tonwechsel nur in Wörtern, die darin stehen (你好 = ni2 hao3). Unsere Prüfung hat Abweichungen darum lange geduldet. Das war falsch, siehe Nachtrag 29.12.2026.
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

## Nachtrag 16.12.2026 abends: Jedes Wort mit Aufnahme, kleinere Bitrate
- **Anlass:** Nur die rund 1.500 Wörter aus den Texten hatten eine Aufnahme. Die übrigen 4.000 Wörter der Wortliste las die Gerätestimme, und viele deutsche Android-Handys haben keine chinesische Systemstimme. Gleichzeitig lag die APK nach 120 Texten bei geschätzt 61,6 MB (Budget 60 MB).
- **Messung:** Kokoro-Aufnahmen direkt mit Opus (voip) in vier Bitraten kodiert, Spracherkennung paraformer-zh als Maß. 40 Sätze je Stimme, Fehler je Zeichen: 20k 2,18 %, 16k 2,12 %, 14k 2,14 %, 12k 2,09 %. 80 einzelne Wörter, gleiche Silben mit Ton erkannt: 20k 41, 16k 40, 12k 45, 10k 40 (einzelne Wörter erkennt das Modell allgemein schlechter, ein Trend nach Bitrate ist nicht sichtbar). Energie über 8 kHz bleibt bis 14k erhalten, bei 12k fällt sie weg (Wideband statt Super-Wideband).
- **Entscheidung:** Sätze 16 kbit/s (volle Bandbreite, wichtigste Hörerfahrung), Wörter 12 kbit/s. Jedes Wort der HSK-Liste kommt in die Sammeldatei; die Liste mit Lesart schreibt `tools/build-texts.mjs` nach `tools/audio/words.json` (Wörter der Texte mit ihrer Lesart im Text, übrige Wörter: einzelne Zeichen nach Wörterbuch, mehrsilbige mit Tonwechsel für 一 und 不, Erhua als Silbe r). Wort-Zeiten im Bundle als gemeinsame Schlüsselzeile `WORD_KEYS` plus Dauer je Stimme `WORD_MS`; jedes Wort ist auf ganze Millisekunden aufgefüllt, darum ergeben sich die Anfänge ohne Rundung.
- **Folgen:** Satz-Audio 19,2 → 15,8 MB, Wort-Audio 7,1 → 15,2 MB (5.576 statt 1.530 Wörter je Stimme), zusammen +4,6 MB. Mit 20 kbit/s wären es +17,8 MB gewesen. JS-Bundle 6,77 MB (vorher 6,79) trotz dreieinhalbmal so vielen Wörtern. Die APK liegt damit bei geschätzt 67 MB; das APK-Budget steigt von 60 auf 70 MB (`wissen/guidelines/app-guidelines-technik.md`). Begründung: Speicher kostet auf dem Handy keine Leistung, und eine Aufnahme ist auf Geräten ohne chinesische Systemstimme die einzige Aussprache. Vergleich: verbreitete Chinesisch-Apps liegen bei über 100 MB (Vermutung, nicht gemessen).
- **Nächste Reserve, falls nötig:** R8-Verkleinerung des Java/Kotlin-Codes (5,9 MB dex), erst mit Test auf echtem Gerät.

## Nachtrag 17.12.2026: 30 Texte je Stufe, Budgets angehoben
- **Anlass:** Elias wünscht 30 statt 20 Texte je Stufe (180 statt 120). Gemessen: APK 67,3 MB bei 120 Texten (Build a3c718ff), JS-Bundle 6,98 MB bei 180 Texten. Jeder Text kostet rund 0,13 MB Audio (beide Stimmen) und 0,0067 MB Bundle.
- **Versuch:** Sätze als eine Zeichenkette je Satz statt einzelner Wort-Objekte gepackt. Ergebnis 7,00 statt 6,98 MB: Hermes legt gleiche Zeichenketten (Wörter, Pinyin) nur einmal ab, gepackte Sätze sind dagegen alle verschieden. Verworfen.
- **Entscheidung:** APK-Budget 70 → 80 MB, Bundle-Budget 7 → 8 MB. Begründung: Hermes blendet den Bytecode direkt ein (kein Parsen), der Startzeit-Test mit sechsfach gedrosselter CPU bleibt die eigentliche Grenze; Speicher kostet keine Leistung.
- **Nächster Schritt ab 40 Texten je Stufe:** Sätze aus dem Bundle in Dateien je Stufe auslagern und beim Öffnen laden (wie die Strichdaten, ADR 0006).

## Nachtrag 18.12.2026: „Langsam“ vorab gedehnt
- **Anlass:** Elias auf dem Handy: Die langsamen Stimmen „leggen dezent, die müssen smoother laufen“. Android dehnt beim Abspielen live (expo-audio → Media3, `PlaybackParameters` mit Sonic, Quelle: `expo-audio` 58.0.12, `AudioPlayer.kt`). Sonic wiederholt dafür Grundperioden der Stimme, das klingt bei 0,7 leicht stockend. Der Parameter `'high'` von `setPlaybackRate` gilt nur für iOS.
- **Entscheidung:** Je Text und Stimme eine vorab gedehnte Datei `assets/audio/<stimme>/l/<text>.ogg` (Tempo 0,7, Opus 12 kbit/s, Sätze mit 250 ms Abstand wie die Wort-Sammeldatei). Gedehnt mit Rubber Band über ffmpeg (Formanten erhalten, weiche Übergänge, Tonhöhe in bester Qualität) aus der normalen Aufnahme, `tools/audio/make-slow.py`, ohne Modell, rund 4 Minuten für alles. Die App spielt den Bereich des Satzes; bei „Mittel“ mit Tempo 1 (das Handy dehnt nicht mehr), bei „Sehr“ und „Etwas“ mit 0,71 und 1,21. Mitlesen rechnet die Position mal 0,7 auf die Zeitmarken der normalen Aufnahme um (Rubber Band dehnt exakt linear, gemessen: Länge genau 1/0,7, Versatz 0 bis 10 ms).
- **Messung:** 60 zufällige Sätze je Stimme, Spracherkennung paraformer-zh int8, Fehler je Zeichen. Normal 1,4 / 1,9 %, vorab gedehnt 16k 1,7 / 1,4 %, 12k 1,4 / 1,4 %, 10k 1,5 / 1,4 % (Frau / Mann). Deutlichkeit bleibt also gleich; ob es flüssiger klingt, misst die Erkennung nicht, das entscheidet das Ohr auf dem Handy.
- **Folgen:** Audio +26,9 MB (Frau 14,6, Mann 12,3), APK geschätzt rund 106 MB; APK-Budget 80 → 110 MB. JS-Bundle 7,60 MB (360 Dateien in `audio-slow.ts`, Dauern in `audio-slow-ms.ts`). Jeder neue Text kostet jetzt rund 0,28 MB Audio. Fehlt eine langsame Datei, spielt die App wie bisher die normale Aufnahme gedehnt ab. Nach neuen Texten: `make-audio.py`, `make-timing.py`, dann `make-slow.py`; `check-audio.mjs` meldet es sonst.
- **Offen:** Auf dem Handy anhören; falls 12 kbit/s rauscht, 16k (+9 MB).

## Nachtrag 19.12.2026: kleiner kodiert
- **Anlass:** APK 106,2 MB nach dem Nachtrag vom 18.12. Elias: „trotzdem schauen, dass wir das komprimieren“.
- **Messung:** 60 Sätze je Stimme, gleiche Spracherkennung, Fehler je Zeichen und Größe: normal 16k/20 ms 2,8 / 2,8 % (647 / 559 KB), 12k/60 ms 2,9 / 2,8 % (438 / 373 KB); langsam 12k/20 ms 2,4 / 3,0 % (662 / 565 KB), 10k/60 ms 2,7 / 2,8 % (525 / 448 KB), 8k/60 ms 2,7 / 3,3 %. Klangbreite: 10k und 12k behalten Energie bis 8 kHz (Breitband), 8k schneidet bei 4 kHz ab und klingt dumpf, verworfen. Längere Opus-Pakete (60 statt 20 ms) sparen bei kleiner Bitrate rund 6 % Verwaltungsdaten.
- **Entscheidung:** Sätze 12 kbit/s mit 60-ms-Paketen (Format `opus-60ms`), langsame Dateien 10 kbit/s mit 60 ms. Wörter bleiben unverändert (`wordCodec` `opus`, 12k/20 ms), weil sie ohne neues Sprechen nicht umkodiert werden müssten und kaum Platz sparen.
- **Umsetzung:** `make-audio.py --recode-from opus,16k` kodiert vorhandene Aufnahmen um, statt Kokoro neu sprechen zu lassen (zwei Stunden, im Cloud-Container nicht durchzuhalten). Sicher, weil der alte Hash mit altem Format nachgerechnet wird; Zeitmarken bleiben gültig. Gegenprobe der fertigen Dateien: normal 2,9 / 2,8 %, langsam 2,6 / 2,8 %.
- **Folgen:** Satz-Audio 25,4 → 17,7 MB, langsam 26,9 → 21,2 MB, zusammen 13,3 MB weniger, APK geschätzt rund 93 MB. APK-Budget 110 → 100 MB.

## Nachtrag 23.12.2026: Kokoro spricht selbst langsam
- **Anlass:** Elias: gedehnte langsame Stimme „klingt immer noch etwas unflüssig“, „es muss wirklich ganz sauber klingen“. Hörproben (`code/hoerproben/langsam-2312*` im Projektordner): Rubber Band 3 (fein), Praat (PSOLA), beides auch ohne Komprimierung, und Kokoro selbst langsam. Elias wählte nach Gehör Kokoro selbst langsam („sehr sauber“), Tempo 0,6, aber „der Anfang wirkt noch etwas schnell“.
- **Entscheidung:** `make-slow.py` lässt Kokoro jeden Satz mit `slowSpeed` 0,6 sprechen und verlangsamt nur den Satzanfang mit Praat sanft (`slowRamp`: Faktor 1,3 am Anfang, nach 1,2 s gleitend auf 1). Opus 12 kbit/s mit 60-ms-Paketen. Weil Kokoro anders betont, bekommt jede langsame Aufnahme eigene Zeitmarken (`SLOW_TIMING`, Spracherkennung wie `make-timing.py`). „Sehr“ (0,5) spielt die Datei nur noch mit 0,85 statt 0,71: Stärkeres Dehnen auf dem Handy (Sonic) wäre wieder unsauber; „Etwas“ (0,85) beschleunigt auf 1,21, das klingt sauber.
- **Messung:** Spracherkennung (paraformer int8) versteht langsam gesprochene Sätze schlechter: Kokoro 0,7 rund 9 %, 0,8 rund 4 %, fertige Dateien (0,6 mit Rampe) 11,6 % (Frau) und 19,2 % (Mann) Fehler je Zeichen. Ein großer Teil sind eingefügte Füllsilben in Pausen und 的/地, aber am Satzanfang sind einzelne Wörter verwaschen (马克 → „妈妈“). Das Ohr entscheidet (Elias), die Zahl ist ein Warnsignal.
- **Folgen:** Kein Dehnen mehr, keine Dehn-Geräusche. Langsames Audio 35,0 MB (Frau 18,7, Mann 16,3), APK geschätzt rund 97 MB von 100. Erzeugung dauert rund 100 Minuten für alle Texte (im Cloud-Container in Stücken: `--max-min 8.6`, speichert nach jedem Text). Neue Texte: `make-audio.py`, `make-timing.py`, `make-slow.py`.
- **Offen:** Satzanfang beim Mann auf dem Handy anhören; falls Wörter verwaschen sind, Kokoro 0,7 mit stärkerer Rampe.

## Nachtrag 29.12.2026: Genau unsere Lautschrift
- **Anlass:** Eine Messung der Tonhöhe fand falsche Töne: 一年 klang wie yī nián, 妈妈 wie mā mā, 晚上 wie wǎn shàng. sherpa-onnx liest nur Wörter aus Kokoros Wörterbuch als Ganzes. Was darin fehlt (妈妈, 朋友, 喜欢, 时候 …), liest es Zeichen für Zeichen mit vollem Ton. Eine erzwungene Lesart galt außerdem für den ganzen Satz.
- **Entscheidung:** `phones.py` legt jede Silbe selbst fest, nach unserem Pinyin. Zwei dritte Töne werden 2-3, erst im Wort, dann von hinten über die Wortgrenzen (我也很好 wó yě hén hǎo). Jedes Satzstück kommt als ein Eintrag ins Wörterbuch, höchstens 10 Zeichen, denn mehr sucht sherpa-onnx nicht. Leichter als gezeigt darf die Stimme nur 个 sprechen sowie 来 und 去 nach einem Verb.
- **Messung:** 14 Geschichten, beide Stimmen, 2.322 Silben im ersten, zweiten und vierten Ton: Nach einem anderen Ton klangen vorher 131, nachher 77. Der erste von zwei dritten Tönen stimmt in 96 % der Fälle, wenn 2-3 im Wörterbuch steht, sonst in 83 % (540 Stellen).
- **Lautschrift:** 不 zwischen Verb und Ergebnis sowie 不 und 一 zwischen zwei gleichen Zeichen sind jetzt auch im Text leicht (听不懂 tīng bu dǒng, 让一让 ràng yi ràng). Regel: `tools/tonwechsel.mjs`.
- **Folgen:** Rund zwei Drittel der Sätze, viele Wörter und alle langsamen Fassungen sind neu gesprochen. Jede Aufnahme trägt jetzt den Schlüssel ihrer Lesart (`reading`). Ändert sich die Regel, finden `make-audio.py` und `make-slow.py` selbst, was neu muss. Vier Prozesse sprechen gleichzeitig (`--jobs`).
- **Nachgehört:** Jeden neuen Satz hat ein Ton-Modell nach der Aufnahme abgehört. War ein anderer Ton deutlich wahrscheinlicher als der gezeigte, gab es zwei weitere Versuche in 5 % anderem Tempo, der klarste blieb. Das Modell gehört nicht zu diesem Repo. `make-audio.py --all` würde alles neu sprechen, aber ohne diese Auswahl, darum nur mit Grund benutzen.

## Nachtrag 31.12.2026: Einzelne Wörter werden aus einem Satz geschnitten
- **Anlass:** Beim Antippen klang ein Wort oft im falschen Ton: 飞机 fiel ab wie fèi jì, 嗨 wie hài. In ganzen Sätzen stimmt derselbe Ton. Ganz allein spricht Kokoro ein Wort wie einen Ausruf, der am Ende abfällt. Darum traf es vor allem erste Töne.
- **Entscheidung:** Jedes Wort steht mitten in einem Satz: „请跟我说， 飞机，…再说一遍。“ (`wordWithin` in `voice.json`). Danach wird es herausgeschnitten (`tools/audio/wort.py`). Komma und Leerzeichen davor, Komma und „…“ dahinter ergeben die saubersten Pausen.
- **Geschnitten wird nach dem Modell:** Kokoro gibt neben dem Klang auch die Dauer jedes Lauts aus, in Takten zu 25 ms. Damit steht fest, wo die Pausen liegen, und dort zählt die leiseste Stelle. Weiche Laute wie l, m, n, y, w und Vokale setzen bis zu 225 ms vor ihrem Takt ein, darum beginnt die Suche vorn entsprechend eher. sherpa-onnx reicht die Dauern nicht weiter, deshalb läuft das Modell für Wörter direkt über onnxruntime. Ganze Sätze in normalem Tempo spricht `make-audio.py` weiter mit sherpa-onnx.
- **Eine Spracherkennung hört mit:** Kokoro schiebt manchmal ein kurzes „äh“ vor das Wort, aus 平凡 wird 无平凡. Darum hört Paraformer jeden ganzen Satz. Zwischen „请跟我说“ und „再说一遍“ müssen genau so viele Silben stehen, wie das Wort hat. Sonst folgen bis zu acht Versuche in leicht anderem Tempo und danach in zwei anderen Sätzen (`wordInstead`), der beste bleibt. Bei einsilbigen Wörtern zählt nur eine Silbe zu viel: Kurze wie 踢 und 低 überhört die Spracherkennung oft ganz, auch wenn sie richtig klingen. Vor Zischlauten wie in 洗 rauscht es manchmal auch in der Pause. Dann helfen zwei deutlich langsamere Versuche (0,85 und 0,8).
- **Erster Ton beim Mann:** Einsilbige Wörter wie 猪 und 书 steigen bei ihm im üblichen Satz am Ende leicht an, zwischen 30 und 90 % der Silbe im Median um 2,0 Halbtöne. In den Geschichten bleibt derselbe Ton eben, am Ende zweisilbiger Wörter auch. In „我们来学， X，…好不好。“ sind es nur noch 0,9 (alle gemessen), und der Ton liegt zwei Halbtöne höher. Darum beginnt der Mann diese Wörter dort (`levelIn` in `voice.json`). Für andere Töne taugt der Satz nicht, ein dritter Ton steigt darin wie ein zweiter.
- **Messung:** Gemessen mit einem kleinen Ton-Modell, das nicht zu diesem Repo gehört. Stichprobe vorher (jedes 75. Wort, beide Stimmen): 26 von 312 Silben klangen deutlich nach einem anderen Ton, 8,3 %. Jetzt ist es keine mehr.
- **Verworfen:** *Zwei „…“ vor dem Wort, geschnitten zwischen den zwei längsten Pausen:* Die Töne stimmten, aber vor vielen Wörtern stand ein „äh“. *Das Wort am Anfang des Satzes* („飞机，…跟我再说一遍。“): Erste Töne stimmen, aber dritte bleiben flach. *Andere Satzzeichen oder ein anderes Tempo ohne Satz:* Ein Viertel bis die Hälfte der schwierigen Wörter bleibt falsch.
- **Folgen:** Alle 5.869 Wörter sind mit beiden Stimmen neu gesprochen, neue nimmt `make-audio.py` von selbst auf demselben Weg auf. Die Sammeldateien werden kleiner, weil die Wörter nicht mehr so lang ausklingen: Frau 9,0 auf 7,7 MB, Mann 7,1 auf 6,9 MB. Ein menschliches Ohr hat die Aufnahmen noch nicht gehört.

## Nachtrag 31.12.2026: Langsame Sätze ohne „äh“
- **Anlass:** Die Spracherkennung, die bei den Wörtern das „äh“ fand, hört es auch in den langsamen Aufnahmen. In 12 Geschichten der Frauenstimme stand vor 86 von 109 Sätzen eine Silbe, die nicht im Text steht. In normalem Tempo war es keine. Sie dauert rund 0,25 Sekunden und ist etwa so laut wie die Sprache. Als Warnzeichen stand es schon im Nachtrag vom 23.12., gezählt hatte es niemand.
- **Ursache:** Kokoro dehnt bei Tempo 0,6 auch die Zeichen, die keine Laute sind: den Anfang des Satzes, Kommas und den Ton der letzten Silbe. In dieser Zeit erzeugt es weiter Stimme.
- **Entscheidung:** `tools/audio/satz.py` spricht den Satz direkt über onnxruntime und kennt darum den Takt jedes Lauts, wie schon bei den Wörtern. Vor einem Laut wird an der leisesten Stelle der letzten 125 ms geschnitten. Nach der letzten Silbe vor einer Pause endet der Satz dort, wo der Pegel vor einem neuen Anschwellen am tiefsten ist. Dazwischen steht Stille, in einem Satz höchstens 0,6 Sekunden. Danach zählt die Spracherkennung die Silben. Stimmt die Zahl nicht, folgen bis zu vier Versuche in leicht anderem Tempo.
- **Nachklang:** Manchmal hört die Spracherkennung trotzdem eine Silbe zu viel, meist ganz am Ende: 等他 klingt wie 等他哦. Die letzte Silbe klingt dort nach ihrem letzten Laut leise weiter, ohne noch einmal anzuschwellen, darum findet die Regel keine Stelle. In so einem Fall ist jeder Satzteil 100 ms nach dem Anfang seines letzten Lauts ausgeblendet, notfalls sofort (`TAILS` in `satz.py`). Für alle anderen Sätze gilt das nicht: Ein früheres Ende könnte ein n oder ng abschneiden. Eine verwechselte Silbe zählt nicht als zu viel (aus 小月笑了 wird für die Spracherkennung 叫月小了).
- **Auch die fertige Aufnahme wird gehört:** Opus macht einen leisen Nachklang manchmal erst deutlich. Stimmt die Zahl der Silben, wandelt `satz.py` den Satz darum einmal um, und die Spracherkennung hört noch einmal hin.
- **Pause zwischen zwei Sätzen:** 600 ms statt 250. Das „äh“ hatte die Pause bisher verlängert, ohne es klängen die Sätze aneinandergereiht.
- **Sanfter Anfang bleibt, wie er klang:** Kokoro spricht die ersten zwei Silben rund 15 und 10 % schneller als den Rest, dagegen hilft die gedehnte Stelle am Anfang (Nachtrag 23.12.). Ihre ersten 250 ms lagen bisher unter dem „äh“. Damit die Silben selbst so lang bleiben, wie Elias sie freigegeben hat, beginnt `slowRamp` jetzt dort, wo es bei der ersten Silbe stand: 1,24 auf 0,95 Sekunden statt 1,3 auf 1,2.
- **Tempo und Fluss bleiben, wie sie waren:** sherpa-onnx spricht einen Satz in Stücken, nach jedem Satzzeichen eines, sobald fünf Zeichen beisammen sind, und kürzt Stille ab 0,2 Sekunden auf ein Fünftel. `pieces` und `fluent` in `satz.py` tun dasselbe. Ohne das liefen lange Sätze rund 15 % schneller, und die Stimme stockte manchmal mitten im Satzteil.
- **Normales Tempo:** Hier steht kein „äh“ vor den Sätzen. In 42 von 2.938 Aufnahmen hörte die Spracherkennung aber eine Silbe zu viel oder zu wenig, meist ganz am Ende oder mitten im Satz, und in drei Sätzen teilte sherpa-onnx ein Wort (nach zwanzig Zeichen ohne Satzzeichen). Zusammen 47 Aufnahmen sind mit `satz.py` neu gesprochen. Jetzt sind es noch 13.
- **Messung:** 12 zufällige Texte mit je 90 Sätzen für beide Stimmen, vorher und nachher. Vorher hörte die Spracherkennung bei der Frau in 88 und beim Mann in allen 90 Sätzen eine Silbe zu viel oder zu wenig, jetzt noch in einem und in keinem. Eine zweite Spracherkennung, mit der das Werkzeug nicht arbeitet, kommt auf 85 und 90 vorher, 4 und 0 jetzt.

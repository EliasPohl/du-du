---
stand: 2026-12-31
sicherheit: belegt
---

# Lessons Learned (ältere Einträge)

Fortsetzung von [lessons-learned.md](lessons-learned.md), gleiches Format, neueste oben.

### „Zufällig“ war nie zufällig (23.12.2026)
- **Unklar:** warum erneutes Wählen von „Zufällig“ keine neue Geschichte brachte.
- **Jetzt bekannt:** Zwei Gründe. Gleiches Thema noch einmal wählen änderte keinen Zustand, und `pickNextText` nahm zuerst die erste ungelesene Serien-Geschichte; da alle Texte zur Serie gehören, wurde der Zufall nie benutzt. Die Tests prüften nur Stufe und Thema. (Belegt, `assets/data/texts.json`)
- **Worauf achten:** Bei Zufall auch testen, dass wirklich Verschiedenes herauskommt, und im E2E-Test dasselbe zweimal antippen.
- Verweis: `src/lib/textbank.ts` (`shuffleText`), Issue #112

### Auswahl wirkt träge, wenn die ganze App neu zeichnet (18.12.2026)
- **Unklar:** warum die Wahl der HSK-Stufe unter „Ich“ verzögert wirkte.
- **Jetzt bekannt:** Jede Einstellung schreibt den ganzen Speicher synchron und zeichnet alle geladenen Tabs neu (Wörter- und Schreibliste der neuen Stufe). Erst danach startete die Gleit-Bewegung. Jetzt merkt sich `Segmented` die Wahl sofort selbst und ruft `onChange` 40 ms später; die Bewegung läuft auf dem UI-Thread weiter. (Vermutung für das Handy, im Browser geprüft; auf dem Gerät mit der nächsten APK prüfen)
- **Worauf achten:** Teure Folgen einer Eingabe nach der sichtbaren Rückmeldung auslösen. In Tests nach einer Auswahl kurz warten, bevor neu geladen wird.
- Verweis: `src/ui/kit.tsx` (`Segmented`), `e2e/app.spec.ts`

### Spracherkennung misst Deutlichkeit, nicht Flüssigkeit (18.12.2026)
- **Unklar:** warum „langsam“ auf dem Handy stockt, obwohl die Messung vom 16.12. gut war.
- **Jetzt bekannt:** Die Messung lief mit Dehnung am Rechner, das Handy dehnt mit Sonic (Media3). Die Erkennung versteht beides, das Ohr hört bei Sonic ein leichtes Stocken. Vorab gedehnt mit Rubber Band klingt es sauber und ist gleich deutlich. Auf Android schrumpft `adjustsFontSizeToFit` die Schrift, wenn ein Nachbar-Knopf die Breite wechselt, und wächst nicht zurück. (Belegt: ADR 0005, Bild von Elias)
- **Worauf achten:** Audio-Varianten mit dem Verfahren messen, das auch das Handy nutzt. Knöpfe nebeneinander mit fester Breite oder ohne wechselnde Beschriftung.

### Erinnerung: „kommt nicht“ heißt oft „noch nicht fällig“ (18.12.2026)
- **Unklar:** warum Elias nach Installation der APK keine Erinnerung bekam.
- **Jetzt bekannt:** Die Uhrzeiten sind 8, 12, 18 und 20 Uhr; wer abends einschaltet, bekommt die erste erst am nächsten Tag. Ohne sofortige Rückmeldung wirkt das kaputt. expo-notifications plant ohne `SCHEDULE_EXACT_ALARM` mit `setAndAllowWhileIdle` (ungenau, aber zuverlässig, auch nach Neustart). Eine Nachricht auf einen nicht angelegten Android-Kanal wird still verworfen. (Belegt, `node_modules/expo-notifications/android/.../ExpoSchedulingDelegate.kt`)
- **Worauf achten:** Beim Einschalten sofort eine Bestätigung zeigen; Kanal vor jeder Planung anlegen. Samsung-Akku-Optimierung kann verzögern (Allgemein).
- Verweis: `src/ui/reminder.ts`

### Für Papa schlicht statt clever (18.12.2026)
- **Unklar:** wie man lange Wortlisten übersichtlich macht.
- **Jetzt bekannt:** Eine A–Z-Gliederung mit Buchstaben-Blatt fand Elias unverständlich, Knöpfe „Mehr/Weniger zeigen“ zu umständlich. Gewählt wurde, was jeder aus großen Apps kennt: einfach scrollen, es lädt nach, Pfeil oder Tab-Antippen nach oben. (Belegt, Feedback Elias im Projekt-Thread 18.12.)
- **Worauf achten:** Erst schauen, wie bekannte Apps ein Problem lösen, und das Vertraute nehmen. Neue Bedienideen nur, wenn es nichts Bekanntes gibt. Im Web scrollt eine `ScrollView` nur mit `style={{ flex: 1 }}` selbst; sonst meldet `onScroll` die volle Inhaltshöhe als Bildschirmhöhe.
- Verweis: Issue #101, `src/ui/kit.tsx` (`ToTop`)

### Web-Version auf einem Unterpfad und auf dem iPhone (16.12.2026)
- **Unklar:** was der Web-Export für GitHub Pages und Safari braucht.
- **Jetzt bekannt:** `experiments.baseUrl` setzt alle Pfade auf `/du-du/` (Belegt, gebaute `index.html`). Bei `web.output: single` greift `+html.tsx` nicht, darum fügt `tools/web-pages.mjs` Manifest und Apple-Tags nachträglich ein; `404.html` fängt Neuladen auf Unterseiten ab. Ältere Safari-Versionen spielen Ogg Opus nicht (https://caniuse.com/opus), daher `canPlayType`-Prüfung mit Rückfall auf die Gerätestimme (Vermutung, bis auf dem iPhone geprüft).
- **Worauf achten:** neue native Pakete brauchen eine `.web`-Variante oder Prüfung; neue Pakete mit nativem Code nie nur für Web einbauen, sonst bricht das OTA-Update der APK.
- Verweis: `tools/web-pages.mjs`, `src/lib/can-play.web.ts`

### Wörterbuch nennt zuerst oft Eigennamen oder seltene Lesarten (16.12.2026)
- **Unklar:** warum 读 als „dòu“, 听 als „yǐn“ und 成功 als Ortsname erschien.
- **Jetzt bekannt:** complete-hsk-vocabulary listet je Wort mehrere Lesarten in Wörterbuch-Reihenfolge, nicht nach Häufigkeit. Die erste zu nehmen war bei rund 300 Wörtern falsch. Jetzt: kein Eigenname > Lesart wie pinyin-pro > mit Ton > Bedeutungen; Partikeln fest neutral; kleine Vorzugsliste (只 zhǐ, 为 wèi …). (Belegt, `tools/__tests__/vocab.test.mjs`)
- **Worauf achten:** bei neuen Daten Stichproben der häufigsten Wörter ansehen, nicht nur seltene.
- Verweis: `tools/build-vocab.mjs` (`pickForm`)

### Gestaltung nur mit Bildern beurteilen (16.12.2026)
- **Unklar:** ob die Oberfläche „gut genug“ ist, solange Tests grün sind.
- **Jetzt bekannt:** Grüne Tests sagen nichts über Wirkung. Elias empfand die App als „gevibed“. Erst die Bildschirmfotos zeigten Emoji als Knöpfe, abgeschnittene Knöpfe auf 360 dp und Satzzeichen allein am Zeilenanfang. (Belegt)
- **Worauf achten:** Vor jedem PR mit sichtbarer Änderung `node tools/screens.mjs` laufen lassen und hell, dunkel, 360 dp und große Schrift ansehen; Einblende-Animationen abwarten (1,6 s).

### Pinyin für ganze Sätze ist unzuverlässig (15.12.2026)
- **Unklar:** warum 一直 als „yī zhí“, 了 als „liǎo“ und 得 als „dé“ erschien.
- **Jetzt bekannt:** pinyin-pro zerlegt den ganzen Satz selbst und liegt dabei bei Partikeln und Sandhi daneben. Besser: Pinyin je vorgegebenem Wort, mehrsilbige Wörter aus dem Wörterbuch (richtige neutrale Töne), 一/不 mit dem Folgewort, Partikeln fest neutral. (Belegt, `tools/__tests__/pinyin.test.mjs`)
- **Worauf achten:** neue Mehrklang-Zeichen (z. B. 行, 长, 还) in neuen Texten stichprobenartig prüfen.
- Verweis: `tools/build-texts.mjs` (`wordPinyin`)

### Abdeckungsschwelle deckt falsche Annahmen auf (15.12.2026)
- **Unklar:** ob die neuen Tests nur Zahlen füllen.
- **Jetzt bekannt:** Sie fanden sofort zwei falsche Annahmen: 猫 ist HSK 2 (nicht 1), Sätze heißen `words`, nicht `tokens`. (Belegt)
- **Worauf achten:** Datenformate in `src/lib/types.ts` nachsehen, nicht aus dem Gedächtnis.
- Verweis: `src/lib/__tests__/data.test.ts`

### GitHub Actions starten nicht bei Billing-Problem (15.12.2026)
- **Unklar:** warum alle Jobs ohne Log scheitern.
- **Jetzt bekannt:** Die Annotation des Check-Runs nennt den Grund („recent account payments have failed or your spending limit…“). Logs gibt es dann nicht. (Belegt)
- **Worauf achten:** bei leerem Log zuerst `gh api repos/<repo>/check-runs/<job>/annotations` lesen.

### Cloud-Umgebung: Expo-Server gesperrt (15.12.2026)
- **Unklar:** warum `npx expo install` mit 403 scheitert.
- **Jetzt bekannt:** api.expo.dev und cdp.expo.dev sind dort gesperrt. `npm install paket@~58` und `EXPO_OFFLINE=1` helfen. (Belegt)
- **Worauf achten:** Versionen zum SDK passend wählen (`npm view paket@~58 version`).

### Baukasten-Merkmale erkennen (16.12.2026)
- **Unklar:** warum die App nach dem ersten Feinschliff noch „gewöhnlich“ wirkte.
- **Jetzt bekannt:** Etiketten in Großbuchstaben, Aufzählungen mit „·“, gleiche Kästen nebeneinander und Schriftzeichen in der Systemschrift sind typische Merkmale schnell gebauter Apps. Erst Song-Schrift und das Siegel als durchgehender Gedanke gaben der App Charakter. (Vermutung, bis Elias es auf dem Handy bestätigt)
- **Worauf achten:** vor dem Bau einen Gedanken aus der Sache wählen und nur dort mutig sein.

### Schrift für Schriftzeichen verkleinern (16.12.2026)
- **Unklar:** ob eine chinesische Schrift die App zu groß macht.
- **Jetzt bekannt:** Noto Serif SC hat 14,8 MB je Stärke. Auf die 1.811 Zeichen der App verkleinert sind es rund 690 KB. (Belegt)
- **Worauf achten:** Nach neuen Texten oder Wörtern meldet `content:check` fehlende Zeichen. Dann `tools/subset-hanzi-font.py` neu laufen lassen.

### Englische Wörterbuchbedeutungen sind unordentlich (15.12.2026)
- **Unklar:** ob CC-CEDICT-Bedeutungen direkt anzeigbar sind.
- **Jetzt bekannt:** Erste Bedeutungen sind oft Dialekt oder Umgangssprache („modem“ bei 猫). Deutsch aus HanDeDict plus `shortMeaning` und `tools/de-overrides.json` für Partikeln. (Belegt)
- **Worauf achten:** neue Wörter stichprobenartig in der App ansehen.

### Web-Export braucht eigenen Speicher (15.12.2026)
- **Unklar:** warum der Web-Export an expo-sqlite scheitert.
- **Jetzt bekannt:** Die Wasm-Datei fehlt im Web-Bundle. `src/lib/kv.web.ts` nutzt localStorage. (Belegt)
- **Worauf achten:** Native Module für Web immer mit `.web.ts`-Variante absichern.

### Standard-Zurück-Knopf ist zu klein (16.12.2026)
- **Unklar:** warum Unterseiten schwer zu verlassen wirkten.
- **Jetzt bekannt:** Der Kopfzeilen-Zurück-Knopf von Expo Router war nur 30×30 und hieß für Screenreader „(tabs), back“. Eigener `BackButton` mit 48 dp und Label „Zurück“. (Belegt, `e2e/ux.spec.ts`)
- **Worauf achten:** Größen messen statt schätzen; der UX-Test prüft jede Unterseite.

### Reanimated unter dem React Compiler (16.12.2026)
- **Unklar:** warum `sv.value = …` als Lint-Fehler kam.
- **Jetzt bekannt:** Die Regel react-hooks/immutability verbietet das Schreiben auf Hook-Werte. `sv.set(…)` nutzen. (Belegt)
- **Worauf achten:** Animationen immer mit `.set()` und `.get()`.

### Web-Test: Rollen und Navigation (16.12.2026)
- **Unklar:** warum E2E-Tests Siegel und Startseite nicht fanden.
- **Jetzt bekannt:** `accessibilityRole="image"` heißt im Web `img`; nach Label suchen ist robuster. Die Startseite bleibt unsichtbar im DOM, daher Knöpfe über `testID` oder `filter({ visible: true })` wählen. `router.dismissAll()` tut nichts ohne Verlauf, darum vorher `canDismiss()` prüfen. (Belegt)
- **Worauf achten:** Ablauf-Tests direkt per Adresse starten, dann fallen solche Fehler auf.

### Mehrfach-Lesarten und doppelte Siegel (16.12.2026)
- **Unklar:** ob pinyin-pro Zeichen wie 种, 长, 地, 只 im Zusammenhang richtig liest.
- **Jetzt bekannt:** Steht das Zeichen allein als Wort, rät die Bibliothek oft die falsche Lesart (种 zhǒng statt zhòng „pflanzen“). Im Quelltext wird die Lesart darum fest angegeben (`种|zhòng`). Ein neuer Test fand außerdem zwei Texte mit gleichem Siegel in HSK 3. (Belegt)
- **Worauf achten:** Bei jedem neuen Text die Einzelzeichen mit mehreren Lesarten gegenlesen; neue Stufen laufen automatisch durch den Siegel-Test.

### Vorlese-Stimme: Fehler stecken in der Lesart, nicht im Klang (16.12.2026)
- **Unklar:** ob eine offene Stimme (Kokoro) für Lernende gut genug ist.
- **Jetzt bekannt:** Alle getesteten Stimmen wurden von einer Spracherkennung zu über 95 % richtig verstanden. Fehler entstehen bei Zeichen mit mehreren Lesarten, weil die Stimme ihr eigenes Wörterbuch nutzt. Unser Pinyin ins Wörterbuch der Stimme zu übertragen löst das; nur 20 von 272 Sätzen brauchten das. (Belegt)
- **Worauf achten:** Nach jeder Textänderung `tools/audio/make-audio.py` laufen lassen; CI meldet es sonst. Gegenprüfung mit `--verify`.

### APK ohne Play Store ist doppelt so groß wie nötig (16.12.2026)
- **Unklar:** wie groß die App ist und warum.
- **Jetzt bekannt:** Eine APK enthält die nativen Bibliotheken für alle vier Prozessortypen, zwei davon nur für Emulatoren. Das waren 53 von 112 MB. Der Play Store teilt das je Gerät auf, eine APK nicht. `expo-build-properties` mit `buildArchs` und `useLegacyPackaging` löst das. Nachmessen geht mit dem Workflow „APK-Größe messen“. (Belegt)
- **Worauf achten:** Nach Änderungen an Paketen oder Assets die Größe nachmessen, nicht schätzen.

### Eine Lint-Warnung versteckte einen Fehler (18.12.2026)
- **Unklar:** warum ältere Safari-Versionen beim Vorlesen still blieben, obwohl es einen Rückfall auf die Gerätestimme gab.
- **Jetzt bekannt:** Beim Umbau auf die Wort-Sammeldatei (#59) fiel der Aufruf `canPlayRecordings()` in `playAsset` weg. ESLint meldete den nun ungenutzten Import nur als Warnung, und Warnungen ließen `npm run check` grün. (Belegt, `git log -S"canPlayRecordings()" -- src/lib/speech.ts`)
- **Worauf achten:** `npm run lint` läuft jetzt mit `--max-warnings 0`. Ein ungenutzter Import nach einem Umbau ist oft ein Hinweis auf verlorene Logik, nicht nur Aufräumarbeit.
- Verweis: `src/lib/speech.ts`, `package.json` (Skript `lint`)

### Auswahl-Zustand im Web: aria-checked statt accessibilityState (16.12.2026)
- **Unklar:** warum Screenreader und Tests die gewählte Option nicht erkannten.
- **Jetzt bekannt:** `accessibilityState` kommt im Web (react-native-web) nicht an, `aria-checked` schon, und RN versteht es auf dem Handy auch. (Belegt durch Playwright `toBeChecked`)
- **Worauf achten:** Für neue Bedienelemente die `aria-*`-Props nutzen.

### Männerstimme etwas weniger deutlich (16.12.2026)
- **Unklar:** ob Stimme 60 so klar ist wie 57.
- **Jetzt bekannt:** Die Spracherkennung stolpert bei Stimme 60 häufiger, vor allem bei 小月 am Satzanfang (13 statt 10 auffällige Sätze). Frau bleibt Standard. (Belegt, aber Spracherkennung ist nur ein Hinweis)
- **Worauf achten:** Wenn Elias die Männerstimme mag, einzelne Sätze anhören; sonst eine andere Männerstimme vergleichen.

Ältere Einträge (16.12.2026): [lessons-learned-archiv.md](lessons-learned-archiv.md)

### Leere Expo-Umgebungsvariable bricht ab (15.12.2026)
- **Unklar:** warum expo-doctor in CI ohne Befund mit Fehler endete.
- **Jetzt bekannt:** `EXPO_OFFLINE: ''` ist ungültig, `expo config` endet mit Exit 7 („Invalid value for environment variable“). Werte nur `0`/`1`/`true`/`false`. (Belegt, lokal nachgestellt)
- **Worauf achten:** Expo-Variablen nie leer setzen, sondern ausdrücklich `'0'`.
- Verweis: `.github/workflows/ci.yml`, Issue #9

### Ränder und 3D-Knöpfe wirken billig (16.12.2026)
- **Unklar:** warum die App auch mit eigenem Charakter noch „nach KI“ aussah.
- **Jetzt bekannt:** 1-px-Rahmen um jedes Element, Rand-in-Rand, Knöpfe mit dicker Unterkante, umbrechende Chip-Reihen und rote Filter neben roten Knöpfen erzeugen Unruhe. Tonale Flächen, flache Knöpfe, eine Werkzeugzeile und Rot nur für die Hauptaktion wirken ruhiger. (Vermutung, bis Elias es auf dem Handy bestätigt)
- **Worauf achten:** Vor einem neuen Baustein fragen: Braucht er einen Rand? Meist nein.

### Zwei Auswahlfelder für einen Wert (16.12.2026)
- **Unklar:** ob die HSK-Stufe in zwei Zeilen à drei Optionen sauber funktioniert.
- **Jetzt bekannt:** Mit der gleitenden Markierung zeigte die zweite Zeile fälschlich eine Auswahl. Ein Wert gehört in ein Auswahlfeld; die Markierung ist versteckt, wenn kein Wert passt. (Belegt)
- **Worauf achten:** Ein Wert, ein Bedienelement.

### Strichdaten: y-Achse und Strichenden (16.12.2026)
- **Unklar:** wie man Make-Me-a-Hanzi-Daten in React Native zeichnet, ohne hanzi-writer (braucht DOM).
- **Jetzt bekannt:** Die Pfade haben y nach oben (`translate(0,900) scale(1,-1)`). Mittellinien reichen nicht immer bis ans Strichende; den echten Umriss nach jedem Strich darüberlegen. Daten nach Codepunkt auf kleine Dateien verteilen, dann liest die App nur, was sie braucht. (Belegt im Web-Test, hell und dunkel)
- **Worauf achten:** Auf dem echten Android-Handy prüfen, ob ClipPath mit Transform richtig sitzt.

### 一/不 in Wörtern: Wörterbuch-Lesart, wenn dort tonlos (16.12.2026)
- **Unklar:** warum 舍不得 als „shè bù dé“ im Text stand.
- **Jetzt bekannt:** `build-texts.mjs` nahm für alle Wörter mit 一 oder 不 die automatische Lesart (wegen Tonwechsel). Steht 一/不 im Wörterbuch tonlos (舍不得 shě bu de), gilt jetzt das Wörterbuch. In den 50 Texten änderte das nur dieses eine Wort. (Belegt per Vergleich vorher/nachher)
- **Worauf achten:** Nach neuen Texten Text-Pinyin gegen Wörterbuch vergleichen; Gegenprüfung neuer Aufnahmen mit `make-audio.py --verify --only h5-`.

### Tabs bleiben geladen: Startwerte aus Einstellungen veralten (16.12.2026)
- **Unklar:** warum die Wortliste immer 953 Wörter zeigte.
- **Jetzt bekannt:** `useState(einstellung)` liest den Wert nur beim ersten Anzeigen. Tabs bleiben geladen, darum blieb die Liste auf der alten Stufe, nachdem sie unter „Stand“ geändert wurde. Lösung: Änderung der Einstellung beim Rendern erkennen und den lokalen Filter nachziehen. (Belegt per e2e-Test)
- **Worauf achten:** Lokaler Zustand, der aus Einstellungen startet, muss Änderungen folgen.

### Zeitmarken je Wort ohne Zeitangaben der Sprachausgabe (16.12.2026)
- **Unklar:** wie man Wort-Zeiten für Kokoro-Aufnahmen bekommt; Kokoro in sherpa-onnx liefert keine.
- **Jetzt bekannt:** Das Paraformer-Modell `sherpa-onnx-paraformer-zh-2023-09-14` liefert Zeitstempel je Zeichen, das int8-Modell von 2025 nicht. Abgleich mit dem bekannten Text per difflib, Lücken interpolieren, 60 ms früher hervorheben. (Belegt im Web: Markierung läuft mit)
- **Worauf achten:** Nach neuen Aufnahmen `make-timing.py` laufen lassen; `content:check` meldet es sonst.

### Neue Texte: Siegel-Zeichen und Lesarten prüfen (16.12.2026)
- **Unklar:** ob neue Texte ohne Nacharbeit durchlaufen.
- **Jetzt bekannt:** Ein Titel mit Fragezeichen ergab das Siegel „？“, ein zweiter Titel mit 家 ein doppeltes Siegel. Der Test „Siegel je Stufe“ hat beides gefunden; `sealChar` nimmt jetzt nur Han-Zeichen. Wörterbuch-Pinyin hat Eigenheiten: 星期天 groß geschrieben, 看看 und 东西 ohne neutralen Ton, darum `|`-Lesart im Quelltext. Klingt ein Satz für die Spracherkennung in beiden Modellen falsch („王明和“ → „王敏额“), hilft Umformulieren.
- **Worauf achten:** Nach neuen Texten die Pinyin-Liste der neuen Sätze einmal lesen und Siegel-Test laufen lassen.

### Langsame Sprachausgabe: messen statt annehmen (16.12.2026)
- **Unklar:** ob eigens langsam erzeugte Aufnahmen besser klingen als gedehnte normale.
- **Jetzt bekannt:** Kokoro wird bei Tempo 0,7 undeutlicher (Spracherkennung 8–10 % Fehler statt 1,5 %). Normale Aufnahme beim Abspielen mit Tonhöhenkorrektur dehnen bleibt bei 1,5 % und halbiert die Größe. (Belegt, ADR 0005)
- **Worauf achten:** Qualität von Audio-Varianten mit Spracherkennung über viele Sätze vergleichen. Nie den Branch wechseln oder stashen, während ein Hintergrundjob in den Arbeitsbaum schreibt (make-timing brach dabei ab); für Parallelarbeit `git worktree` nutzen.

### 过 ist nicht immer die Partikel guo (16.12.2026)
- **Unklar:** ob die Partikel-Regel in `build-texts.mjs` (过 → guo) immer stimmt.
- **Jetzt bekannt:** Als Verb heißt es guò: „过了三天“, „没过多久“, „过圣诞节“. Ebenso 得 dé in „得了亚军“, 只 zhǐ statt zhī, 了 liǎo in „去不了“. Ein Durchlauf über alle Texte fand zwei alte Fehler.
- **Worauf achten:** Bei 过, 得, 了, 着 und 只 die Pinyin-Liste neuer Sätze lesen und im Zweifel `|`-Lesart setzen.

### Viele kleine Assets kosten Bundle-Platz (16.12.2026)
- **Unklar:** warum das Hermes-Bundle mit jedem Text wuchs, obwohl Audio nicht im Bundle liegt.
- **Jetzt bekannt:** Jedes `require()` eines Assets wird ein eigenes Modul mit Metadaten (rund 285 Byte). 2.000 Wort-Dateien waren 0,5 MB Bundle. Eine Sammeldatei mit Zeitbereichen spart das fast ganz.
- **Worauf achten:** Bei vielen gleichartigen Assets (Audio, Strichdaten) an Sammeldateien denken. Bundle-Größe nur im Haupt-Checkout messen, nicht in einem Worktree mit verlinktem `node_modules` (falsche 2,7 MB).

## 17.12.2026: Themen von Hand, Texte kurz halten

- **Vorher:** Themen per Stichwort in englischen Bedeutungen; Hinweise in der App als ganze Sätze.
- **Jetzt bekannt:** Stichwortsuche ordnet vieldeutige Zeichen falsch ein (的 unter „Zeit“). Von Hand in `tools/themes/hskN.txt` ist zuverlässig. Elias findet lange Hinweise störend: Hinweise in der App auf wenige Wörter kürzen („Rot unterstrichen = neues Wort“). Zähler wie „3 von 3 neu“ verwirren; besser „3 Geschichten“ oder „2 von 3 gelesen“.
- **Fehlertolerante Suche:** Ein Buchstabe Abstand nur auf ganze Begriffe, Wortanfänge erst ab sechs Buchstaben, sonst zu viele Treffer („Kaze“ fand „Kamera“). (Belegt per Unit-Test)
- **Expo-Kontingent:** Der kostenlose Expo-Plan hatte am 17.12. alle Android-Builds des Monats verbraucht (frei erst ab 01.01.). Ausweg ohne Kosten: `eas build --local` im Workflow „Android-APK (auf GitHub gebaut)“, gleicher Schlüssel von EAS, APK als GitHub-Release. Nicht für jede Kleinigkeit eine APK bauen: reine JS-Änderungen gehen auch per `eas update` (gleicher Fingerprint).

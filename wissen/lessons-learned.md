---
stand: 2026-12-25
sicherheit: belegt
---

# Lessons Learned

Neueste oben. Je Eintrag: **Was war unklar** · **Was wir jetzt wissen** · **Worauf achten** · Verweis.

### Aufnahmen beim Nachsprechen blieben liegen (28.12.2026)
- **Unklar:** was mit „Mich anhören“-Aufnahmen passiert.
- **Jetzt bekannt:** `expo-speech-recognition` legt mit `persist: true` je Versuch eine neue Datei im Zwischenspeicher an und löscht nie. (Belegt, `ExpoSpeechService.kt`) Ein fester `outputFileName` überschreibt.
- **Worauf achten:** Wer Dateien anlegt, regelt gleich, wer sie löscht.

### HanDeDict: erste Bedeutung oft falsch (28.12.2026)
- **Unklar:** ob die deutschen Bedeutungen zu den Geschichten passen.
- **Jetzt bekannt:** Bei rund 430 der 2.300 Wörter aus den Geschichten stand zuerst etwas Seltenes oder Falsches (要 „Hauptpunkt“, 累 „anhäufen“). Korrekturen stehen in `tools/de-overrides.json`. (Belegt, Abgleich Wort für Wort)
- **Worauf achten:** Neue Wörter nie ungesehen aus HanDeDict übernehmen, sondern in `de-overrides.json` nachtragen.

### Lange Liste endet im Browser nach 20 Wörtern (28.12.2026)
- **Unklar:** warum der Test „Lange Listen“ manchmal scheiterte.
- **Jetzt bekannt:** Scrollt man, bevor die Zeilen vermessen sind, lädt die FlatList von react-native-web nichts mehr nach (6 von 84 Versuchen). Ein wechselndes `extraData` am Listenende stößt sie an (danach 0 von 92). (Belegt, gemessen im Browser)
- **Worauf achten:** Einen wackligen Test erst messen, dann reparieren.

### Web am Laptop: Leertaste, Aufnahme und Browser (25.12.2026)
- **Unklar:** warum am Rechner Schalter nicht auf die Leertaste hörten und „Mich anhören“ immer grau war.
- **Jetzt bekannt:** react-native-web lässt die Leertaste nur bei Rolle „button“ wirken (`PressResponder.js`), nicht bei checkbox, radio und tab. Die Web-Variante von expo-speech-recognition liefert nie eine Aufnahme (`uri: null`). Nach einem Mausklick behält der Knopf den Fokus und würde die Leertaste mitbekommen. (Belegt, `e2e/laptop.spec.ts`)
- **Worauf achten:** Tastenkürzel nur über `useShortcuts`. Bilder auch bei 1366 × 650 ansehen, so viel bleibt auf einem kleinen Laptop neben der Browserleiste.
- Verweis: [ADR 0009](../docs/adr/0009-laptop-ansicht.md)

### Zeit im Bildschirm veraltet, wenn die App offen bleibt (23.12.2026)
- **Unklar:** warum Startseite und Erinnerung am nächsten Morgen noch den Vortag kannten.
- **Jetzt bekannt:** Android hält die App über Nacht im Speicher. `new Date()` oder `dayKey()` direkt im Bildschirm laufen nur beim Neuzeichnen, der React Compiler merkt sich das Ergebnis sogar. (Belegt, `e2e/review.spec.ts` „über Nacht“)
- **Worauf achten:** Heute, Uhrzeit und Fälligkeit immer über `useNow()`, Lernzeit über `useStudyTime()`. Bei neuen Bildschirmen „Sehr groß“ auf 360 × 640 mit langen Wörtern ansehen.
- Verweis: Issue #115, `src/ui/use-now.ts`, `src/ui/study-time.ts`

### Wörter außerhalb der HSK-Liste brauchen eine Bedeutung (23.12.2026)
- **Unklar:** warum 火车站 beim Antippen „—“ zeigte.
- **Jetzt bekannt:** Zusammensetzungen aus bekannten Teilen zählten als bekannt, darum meldete der Bau nichts. (Belegt)
- **Worauf achten:** Fehlt eine Bedeutung, bricht `tools/build-texts.mjs` ab und nennt die Wörter. Dann `tools/gloss-extra.txt` ergänzen.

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

### Entwickler-Verifizierung: 20 Geräte, nicht 50 (18.12.2026)
- **Unklar:** was ab 2027 für APKs außerhalb des Play Stores gilt.
- **Jetzt bekannt:** Seit 30.09.2026 brauchen Apps auf zertifizierten Geräten in Brasilien, Indonesien, Singapur und Thailand einen verifizierten Entwickler, 2027 weltweit. Das kostenlose Konto für Hobby-Entwickler (nur E-Mail, kein Ausweis) erlaubt bis zu 20 Geräte; frühere Notizen nannten 50. (Belegt, [Android Developers Blog](https://developer.android.com/blog/posts/android-developer-verification-rolling-out-to-all-developers-on-play-console-and-android-developer-console))
- **Worauf achten:** Zahlen zu Fristen und Grenzen immer frisch nachsehen, sie ändern sich schneller als Notizen.
- Verweis: [Recherche 18.12.](recherchen/2026-12-18-best-practices.md), [ADR 0001](../docs/adr/0001-expo-und-apk.md)

### Eine Lint-Warnung versteckte einen Fehler (18.12.2026)
- **Unklar:** warum ältere Safari-Versionen beim Vorlesen still blieben, obwohl es einen Rückfall auf die Gerätestimme gab.
- **Jetzt bekannt:** Beim Umbau auf die Wort-Sammeldatei (#59) fiel der Aufruf `canPlayRecordings()` in `playAsset` weg. ESLint meldete den nun ungenutzten Import nur als Warnung, und Warnungen ließen `npm run check` grün. (Belegt, `git log -S"canPlayRecordings()" -- src/lib/speech.ts`)
- **Worauf achten:** `npm run lint` läuft jetzt mit `--max-warnings 0`. Ein ungenutzter Import nach einem Umbau ist oft ein Hinweis auf verlorene Logik, nicht nur Aufräumarbeit.
- Verweis: `src/lib/speech.ts`, `package.json` (Skript `lint`)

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

### Leere Expo-Umgebungsvariable bricht ab (15.12.2026)
- **Unklar:** warum expo-doctor in CI ohne Befund mit Fehler endete.
- **Jetzt bekannt:** `EXPO_OFFLINE: ''` ist ungültig, `expo config` endet mit Exit 7 („Invalid value for environment variable“). Werte nur `0`/`1`/`true`/`false`. (Belegt, lokal nachgestellt)
- **Worauf achten:** Expo-Variablen nie leer setzen, sondern ausdrücklich `'0'`.
- Verweis: `.github/workflows/ci.yml`, Issue #9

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

### Gestaltung nur mit Bildern beurteilen (16.12.2026)
- **Unklar:** ob die Oberfläche „gut genug“ ist, solange Tests grün sind.
- **Jetzt bekannt:** Grüne Tests sagen nichts über Wirkung. Elias empfand die App als „gevibed“. Erst die Bildschirmfotos zeigten Emoji als Knöpfe, abgeschnittene Knöpfe auf 360 dp und Satzzeichen allein am Zeilenanfang. (Belegt)
- **Worauf achten:** Vor jedem PR mit sichtbarer Änderung `node tools/screens.mjs` laufen lassen und hell, dunkel, 360 dp und große Schrift ansehen; Einblende-Animationen abwarten (1,6 s).

### Baukasten-Merkmale erkennen (16.12.2026)
- **Unklar:** warum die App nach dem ersten Feinschliff noch „gewöhnlich“ wirkte.
- **Jetzt bekannt:** Etiketten in Großbuchstaben, Aufzählungen mit „·“, gleiche Kästen nebeneinander und Schriftzeichen in der Systemschrift sind typische Merkmale schnell gebauter Apps. Erst Song-Schrift und das Siegel als durchgehender Gedanke gaben der App Charakter. (Vermutung, bis Elias es auf dem Handy bestätigt)
- **Worauf achten:** vor dem Bau einen Gedanken aus der Sache wählen und nur dort mutig sein.

### Schrift für Schriftzeichen verkleinern (16.12.2026)
- **Unklar:** ob eine chinesische Schrift die App zu groß macht.
- **Jetzt bekannt:** Noto Serif SC hat 14,8 MB je Stärke. Auf die 1.811 Zeichen der App verkleinert sind es rund 690 KB. (Belegt)
- **Worauf achten:** Nach neuen Texten oder Wörtern meldet `content:check` fehlende Zeichen. Dann `tools/subset-hanzi-font.py` neu laufen lassen.

### Web-Test: Rollen und Navigation (16.12.2026)
- **Unklar:** warum E2E-Tests Siegel und Startseite nicht fanden.
- **Jetzt bekannt:** `accessibilityRole="image"` heißt im Web `img`; nach Label suchen ist robuster. Die Startseite bleibt unsichtbar im DOM, daher Knöpfe über `testID` oder `filter({ visible: true })` wählen. `router.dismissAll()` tut nichts ohne Verlauf, darum vorher `canDismiss()` prüfen. (Belegt)
- **Worauf achten:** Ablauf-Tests direkt per Adresse starten, dann fallen solche Fehler auf.

### Ränder und 3D-Knöpfe wirken billig (16.12.2026)
- **Unklar:** warum die App auch mit eigenem Charakter noch „nach KI“ aussah.
- **Jetzt bekannt:** 1-px-Rahmen um jedes Element, Rand-in-Rand, Knöpfe mit dicker Unterkante, umbrechende Chip-Reihen und rote Filter neben roten Knöpfen erzeugen Unruhe. Tonale Flächen, flache Knöpfe, eine Werkzeugzeile und Rot nur für die Hauptaktion wirken ruhiger. (Vermutung, bis Elias es auf dem Handy bestätigt)
- **Worauf achten:** Vor einem neuen Baustein fragen: Braucht er einen Rand? Meist nein.

### Zwei Auswahlfelder für einen Wert (16.12.2026)
- **Unklar:** ob die HSK-Stufe in zwei Zeilen à drei Optionen sauber funktioniert.
- **Jetzt bekannt:** Mit der gleitenden Markierung zeigte die zweite Zeile fälschlich eine Auswahl. Ein Wert gehört in ein Auswahlfeld; die Markierung ist versteckt, wenn kein Wert passt. (Belegt)
- **Worauf achten:** Ein Wert, ein Bedienelement.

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

### Auswahl-Zustand im Web: aria-checked statt accessibilityState (16.12.2026)
- **Unklar:** warum Screenreader und Tests die gewählte Option nicht erkannten.
- **Jetzt bekannt:** `accessibilityState` kommt im Web (react-native-web) nicht an, `aria-checked` schon, und RN versteht es auf dem Handy auch. (Belegt durch Playwright `toBeChecked`)
- **Worauf achten:** Für neue Bedienelemente die `aria-*`-Props nutzen.

### Männerstimme etwas weniger deutlich (16.12.2026)
- **Unklar:** ob Stimme 60 so klar ist wie 57.
- **Jetzt bekannt:** Die Spracherkennung stolpert bei Stimme 60 häufiger, vor allem bei 小月 am Satzanfang (13 statt 10 auffällige Sätze). Frau bleibt Standard. (Belegt, aber Spracherkennung ist nur ein Hinweis)
- **Worauf achten:** Wenn Elias die Männerstimme mag, einzelne Sätze anhören; sonst eine andere Männerstimme vergleichen.

Ältere Einträge (16.12.2026): [lessons-learned-archiv.md](lessons-learned-archiv.md)

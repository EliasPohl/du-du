---
stand: 2027-01-01
sicherheit: belegt
---

# Lessons Learned (ältere Einträge)

Fortsetzung von [lessons-learned.md](lessons-learned.md), gleiches Format, neueste oben.

### Ein iPhone prüfen, ohne eins zu haben (30.12.2026)
- **Unklar:** wie sich Dúdu auf einem iPhone verhält. Niemand im Projekt hat eins, und einen Mac gibt es auch nicht.
- **Jetzt bekannt:** GitHub stellt für öffentliche Repos kostenlos Macs bereit. Dort lässt sich die App ohne Apple-Konto für den Simulator bauen und mit Maestro durchklicken. Schon der erste Lauf fand zwei Fehler: Man wurde die Tastatur nicht mehr los, und beim Nachsprechen stand ein Hinweis, der nur für Android stimmte. (Belegt)
- **Worauf achten:** Maestro nennt einen Knopf auch dann sichtbar, wenn er hinter der Tastatur liegt. Darum die Bilder ansehen und nicht nur auf Grün. Klang und Mikrofon prüft nur ein echtes Gerät.
- Verweis: [iphone.md](iphone.md), Issue #149

### Ein Textfeld behält seinen Text besser selbst (30.12.2026)
- **Unklar:** warum auf dem nachgebauten iPad aus „mao“ nur „m“ wurde.
- **Jetzt bekannt:** Schickt die App dem Feld jeden Buchstaben zurück (`value`), kommt auf dem iPhone und iPad bei schnellem Tippen die Antwort zu spät, und Buchstaben gehen verloren. Das ist ein [offener Fehler in React Native](https://github.com/facebook/react-native/issues/44157). `src/ui/search-field.tsx` behält den Text darum selbst, die App leert ihn nur noch. (Belegt: auf dem iPad in einem von zwei Durchläufen gesehen, mit dem neuen Feld kam bei vier schnell getippten Wörtern jeder Buchstabe an)
- **Worauf achten:** Auf Android nicht `autoCorrect={false}` setzen, das schaltet dort alle Vorschläge der Tastatur ab. Ein Test mit langsamem Tippen findet den Fehler nicht.
- Verweis: [iphone.md](iphone.md), Issue #149

### Eine Seite, die man nicht sieht, kann trotzdem oben liegen (30.12.2026)
- **Unklar:** warum die Startseite im nachgebauten Handy manchmal auf keinen Tipp reagierte. In JavaScript war dabei alles richtig.
- **Jetzt bekannt:** Der Umblätterer der Reiter (`react-native-pager-view` 9) hält auf Android nur die Seite daneben bereit. Springt man weiter, bleibt die alte manchmal unsichtbar über der neuen liegen, und React Native gibt jeden Tipp der obersten Ansicht. (Belegt: Baum der Ansichten aus `dumpsys activity`, im nachgebauten Handy nachgestellt)
- **Worauf achten:** Reagiert nur das Handy nicht und der Browser schon, zuerst den Baum der Ansichten ansehen, dann den eigenen Code. Einen neuen Test immer auch gegen die kaputte Fassung laufen lassen: Zwei Entwürfe für den Starttest waren dort grün, erst der dritte Weg zeigt den Fehler jedes Mal.
- Verweis: Issue #147, `src/ui/pager.android.ts`

### Android macht für die Tastatur keinen Platz mehr (30.12.2026)
- **Unklar:** ob ein Textfeld auf dem Handy gut zu bedienen ist. Der Browser zeigt keine Tastatur, das nachgebaute Handy hatte keine.
- **Jetzt bekannt:** Seit Apps bis an den Rand zeichnen (`edgeToEdgeEnabled`), schiebt `adjustResize` nichts mehr hoch, die Knöpfe unter dem Feld liegen hinter der Tastatur. (Belegt)
- **Worauf achten:** Seiten mit Textfeld über `Screen` bauen oder `useKeyboardHeight()` nutzen (`src/ui/use-keyboard.ts`) und einmal mit offener Tastatur ansehen.

### Zwei Berührungen, bevor der Bildschirm nachkommt (29.12.2026)
- **Unklar:** was passiert, wenn man schneller tippt oder schreibt, als das Handy zeichnet. Im Browser war alles grün, weil dort jedes Ereignis einzeln ankommt.
- **Jetzt bekannt:** React Native reicht gestaute Berührungen in einem Rutsch weiter, und React zeichnet erst danach neu. Der zweite Tipp sieht noch den Stand vor dem ersten: Die Lektion ging doppelt auf, „Gewusst“ zählte zweimal, beim Schreiben fehlten Striche. (Belegt: im nachgebauten Handy und mit Tests, die vorher rot waren)
- **Worauf achten:** Knöpfe nur über `PressableScale`, dort zählt ein Doppeltipp einmal. Wer beim Berühren weiterzählt, hält den Stand in einer Ref statt nur in `useState`. Im Test alle Ereignisse in einem `evaluate` schicken.
- Verweis: Issue #142, `src/ui/kit.tsx` (`useOnce`), `src/ui/write-pad.tsx`, `e2e/tippen.spec.ts`

### Der Browser zeigt nicht, was beim ersten Start auf dem Handy passiert (29.12.2026)
- **Unklar:** ob die Oberfläche auf einem Android-Gerät genauso aussieht wie im Browser. Fast alle Bilder und Tests kamen von dort.
- **Jetzt bekannt:** Nein. Wächst eine Karte, während sie mit `entering` einblendet, behält Reanimated auf Android die alte Höhe, und die nächste Karte liegt darüber. Aufgefallen im Android-Emulator, als die Symbole erst nach dem ersten Bild luden und der Text daneben umbrach. (Belegt, zweimal gemessen, mit `Appear` weg)
- **Worauf achten:** Einblenden nur mit `Appear` (`src/ui/kit.tsx`), die Lint-Regel lehnt `entering` ab. Der Starttest jeder APK (`tools/apk-starttest.py`) prüft, dass kein Text aus seiner Karte ragt.

### Eine geduldete Abweichung war hundertfach ein Fehler (29.12.2026)
- **Unklar:** ob die Aufnahmen so klingen, wie die Lautschrift es zeigt. Die Spracherkennung fand kaum Fehler, und Unterschiede beim leichten Ton galten als harmlos.
- **Jetzt bekannt:** Zwei von drei Sätzen hatten mindestens eine Silbe im falschen Ton (mā mā, yī nián). Die Spracherkennung schreibt trotzdem die richtigen Zeichen, weil sie aus dem Zusammenhang rät. (Belegt, [ADR 0005](../docs/adr/0005-vorlese-stimme.md), Nachtrag 29.12.)
- **Worauf achten:** Bevor eine Prüfung etwas duldet, zählen, wie oft es vorkommt, und ein paar Fälle anhören oder messen.

### Der Browser verrät nicht, welche Buchstaben der Schrift fehlen (29.12.2026)
- **Unklar:** ob die Schrift der App alle Pinyin-Buchstaben hat. Auf jedem Bild aus dem Browser sah alles richtig aus.
- **Jetzt bekannt:** Nein. Figtree kennt ǐ, ǒ, ǔ, ǖ, ǘ, ǚ und ǜ nicht. Der Browser setzt sie aus Buchstabe und Tonzeichen zusammen, Android nimmt dafür zuerst eine andere Schrift, die den fertigen Buchstaben hat (Belegt, [Quelltext von Android](https://android.googlesource.com/platform/frameworks/minikin/+/android-9.0.0_r12/libs/minikin/FontCollection.cpp)). Auf einem echten Handy hat es noch niemand verglichen.
- **Worauf achten:** Eine Schrift an ihrer Zeichenliste prüfen, nicht am Bild. `tools/check-font.mjs` liest sie jetzt für Buchstaben mit. Kommt eine neue Schriftdatei, danach `tools/add-pinyin-letters.py` aufrufen.

### Geschichten einzeln geprüft passen nicht von selbst zusammen (29.12.2026)
- **Unklar:** ob einzeln geschriebene und einzeln geprüfte Geschichten auch zusammenpassen.
- **Jetzt bekannt:** Nein. Mark machte Anna einen Antrag und heiratete dann Lili, Papa bestand die Fahrprüfung, obwohl er schon in HSK 1 Auto fährt, und Opas Alter passte nicht zu den Jahren dazwischen. Aufgefallen ist es erst beim Lesen aller Geschichten hintereinander. (Belegt, Issue #134)
- **Worauf achten:** Vor einer neuen Geschichte die anderen Geschichten mit denselben Figuren lesen. Neue Namen brauchen eine Zeile mit Pinyin in `tools/eigennamen.txt`. Ändert sich ein Titel, auch das Siegel-Zeichen prüfen (`SEAL_OVERRIDE` in `src/lib/data.ts`).

### Ein Zeichen, zwei Lesarten, eine Bedeutung (28.12.2026)
- **Unklar:** ob die Bedeutungen in den Geschichten stimmen, seit die Wortliste geprüft ist.
- **Jetzt bekannt:** Nein. In einer Geschichte zählt die Lesart: 16-mal stand zu 只 (zhī) „nur“. Aufgefallen ist es erst, als
  jedes Wort eines Textes mit Pinyin und Bedeutung nebeneinander gelesen wurde. (Belegt, Abgleich aller Texte)
- **Worauf achten:** Neue Texte einmal ganz so lesen, wie sie der Lernende sieht: Wort, Pinyin, Bedeutung. Danach die Regel
  dahinter in den Bau einbauen, nicht nur die Stelle berichtigen.
- Verweis: [ADR 0002](../docs/adr/0002-inhalte-vorab-gebaut.md), Issue #132

### Entwickler-Verifizierung: Regeln ändern sich schneller als Notizen (29.12.2026)
- **Unklar:** was ab 2027 für APKs außerhalb des Play Stores gilt.
- **Jetzt bekannt:** Ab Januar 2027 prüft Google weltweit, wer hinter einer App steht, zuerst bei Apps aus sieben Stores, bis März 2027 bei weiteren, danach nach und nach bei jeder Installation. Einen Tag für Deutschland gibt es noch nicht. (Belegt, [Android Developers Blog 19.11.2026](https://developer.android.com/blog/posts/android-developer-verification-2027), [Zeitplan](https://developer.android.com/developer-verification/guides/distributor-resources)) Eine nicht angemeldete App lässt sich dann nur noch über den „erweiterten Weg“ in den Entwickleroptionen (einmalig, ein Tag Wartezeit) oder per ADB installieren und aktualisieren. (Belegt, [FAQ](https://developer.android.com/developer-verification/guides/faq)) Das kostenlose Hobby-Konto erlaubt wieder 50 Geräte, nimmt aber nur Paketnamen an, die es auf Android noch nie gab. (Belegt, [Hilfe](https://support.google.com/android-developer-console/answer/17131204?hl=en)) Für eine App, die schon verteilt ist, bleibt damit wohl nur ein volles Konto (einmalig 25 $, mit Ausweis). (Vermutung)
- **Worauf achten:** Zahlen zu Fristen und Grenzen immer frisch nachsehen. Zum Anmelden braucht es eine APK mit einer Nachweis-Datei, signiert mit dem Schlüssel von EAS.
- Verweis: [Recherche 18.12.](recherchen/2026-12-18-best-practices.md), [ADR 0001](../docs/adr/0001-expo-und-apk.md)

### Aufnahmen beim Nachsprechen blieben liegen (28.12.2026)
- **Unklar:** was mit „Mich anhören“-Aufnahmen passiert.
- **Jetzt bekannt:** `expo-speech-recognition` legt mit `persist: true` je Versuch eine neue Datei im Zwischenspeicher an und löscht nie. (Belegt, `ExpoSpeechService.kt`) Ein fester `outputFileName` überschreibt.
- **Worauf achten:** Wer Dateien anlegt, regelt gleich, wer sie löscht.

### HanDeDict: erste Bedeutung oft falsch (28.12.2026)
- **Unklar:** ob die deutschen Bedeutungen zu den Geschichten passen.
- **Jetzt bekannt:** Bei rund 430 der 2.300 Wörter aus den Geschichten stand zuerst etwas Seltenes oder Falsches (要 „Hauptpunkt“, 累 „anhäufen“). Korrekturen stehen in `tools/de-overrides.json`. (Belegt, Abgleich Wort für Wort)
- **Nachtrag 1.1.2027:** Die übrigen 3.000 Wörter der Liste hatte niemand gelesen. 178 waren leer und erschienen auf Englisch, viele andere führten in die Irre (书 „schreiben“, 挣 ohne „verdienen“). Aufgefallen ist es erst beim Mitlesen der Vorlesefunktion, obwohl `stand.md` „alle mit deutscher Bedeutung“ behauptete. (#174)
- **Worauf achten:** Neue Wörter nie ungesehen aus HanDeDict übernehmen, sondern in `de-overrides.json` nachtragen. Lücken zählt jetzt ein Test.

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

Noch ältere Einträge: [lessons-learned-archiv-2.md](lessons-learned-archiv-2.md)

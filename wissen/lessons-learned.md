---
stand: 2027-01-01
sicherheit: belegt
---

# Lessons Learned

Neueste oben. Je Eintrag: **Was war unklar** · **Was wir jetzt wissen** · **Worauf achten** · Verweis.

### Eine geplante Uhrzeit ist ein Augenblick, keine Uhrzeit (01.01.2027)
- **Unklar:** was nach einem Flug nach China mit der Erinnerung passiert. Kein Test und kein Mensch hatte die Zeitzone je gewechselt.
- **Jetzt bekannt:** Die für 18 Uhr käme dort um 1 Uhr nachts. Die App selbst bleibt bei „Guten Abend“, solange sie im Speicher liegt: Hermes liest die Zeitzone nur beim Start. Im Browser fällt beides nie auf.
- **Worauf achten:** Bei allem mit Uhrzeit oder Tag einmal die Zeitzone wechseln, mit der App im Hintergrund und beendet: `adb shell "settings put global auto_time_zone 0; cmd alarm set-timezone Asia/Shanghai"`, danach `adb shell dumpsys alarm` lesen.
- Verweis: Issue #185, [ADR 0010](../docs/adr/0010-puenktliche-erinnerung.md)

### Was sich mit jedem Wort ändert, gehört in einen eigenen Baustein (01.01.2027)
- **Unklar:** warum das Vorlesen einer langen Geschichte ein langsames Handy zur Hälfte auslastete, obwohl sich dabei nur ein Wort färbt.
- **Jetzt bekannt:** Der React Compiler merkt sich eine Liste in einem großen Baustein nur als Ganzes. Mit jedem gesprochenen Wort entstand darum die ganze Geschichte neu, mit allen 145 Wörtern. Außerdem bekam jedes Wort beim Öffnen schon seine Animationen, obwohl noch keines vorgelesen wird. Jetzt ist jeder Satz ein eigener Baustein, und beweglich wird ein Wort erst, wenn es dran ist. In zehn Sekunden Vorlesen stockte es vorher 15-mal, jetzt fast nie (Belegt, Issue #183).
- **Worauf achten:** Ändert sich in einer Liste nur eine Zeile, jede Zeile als eigenen Baustein schreiben und ihr nur geben, was sie selbst betrifft. In einer Liste nie frisch gebaute Objekte vergleichen: Am Laptop blieb das angeklickte Wort deshalb nie markiert. Stocken zählt der Browser selbst (`longtask` in `e2e/leistung.spec.ts`).
- Verweis: Issue #183

### Tempo misst man mit dem Lernstand von einem Jahr (01.01.2027)
- **Unklar:** ob die App schnell genug ist. Die Tests maßen Start und Wortliste, mit leerem Lernstand und einer Grenze von drei Sekunden. Beides war immer grün.
- **Jetzt bekannt:** Mit 1.500 gemerkten Wörtern und sechsfach gebremstem Prozessor brauchte „flugzeug“ in der Suche 1,3 Sekunden, jeder Buchstabe wartete auf die Liste. Der ganze Verlauf brauchte ebenso lange. Jetzt sind es 0,6 und 0,7 Sekunden (Belegt, `e2e/leistung.spec.ts`). Ein Reiter entstand seit SDK 58 erst beim Öffnen, obwohl die Einstellung für den Nachbarn noch dastand.
- **Worauf achten:** Was auf ein Tippen folgt, mit vollem Lernstand messen und eine eigene, enge Grenze setzen. Erst die Anzeige, dann die Liste (`useDeferredValue`). Nach einem Sprung im SDK nachsehen, ob Einstellungen fürs Tempo noch wirken.
- Verweis: Issue #181, [ADR 0007](../docs/adr/0007-tabs-wischen.md)

### Ein neuer Inhalt rollt nicht von selbst nach oben (01.01.2027)
- **Unklar:** warum der nächste Satz beim Nachsprechen manchmal nicht zu sehen war.
- **Jetzt bekannt:** Nach dem Sprechen ist die Seite auch auf großen Handys länger als der Bildschirm. Man rollt zum Knopf, und der nächste Satz begann dann über dem Bildrand: Ein `ScrollView` behält seine Stelle, wenn nur der Inhalt wechselt (Belegt, `e2e/groessen.spec.ts`).
- **Worauf achten:** Wo dieselbe Seite nacheinander Verschiedenes zeigt, `useFromTop` benutzen. In Tests nach jedem Schritt prüfen, ob der Anfang im Bild steht, nicht nur, ob er da ist.
- Verweis: `useFromTop` in `src/ui/kit.tsx`, [gestaltung.md](gestaltung.md)

### TalkBack kommt mit nichts zurecht, was höher ist als der Bildschirm (01.01.2027)
- **Unklar:** ob man die Seite mit den Lizenzen und das Nachsprechen auch mit der Vorlesefunktion bis zum Ende durchgehen kann. Die Prüfung mit axe-core war grün.
- **Jetzt bekannt:** Nicht immer (Belegt, Mitschrift und Bilder im nachgebauten Handy). Ein Text, der nicht auf den Bildschirm passt, wird zwar gelesen, danach blättert jedes Wischen aber stumm nur eine Seite weiter. Ein Element mit `accessible`, das so hoch ist, rückt Android beim Wischen zurecht, und TalkBack springt dabei zurück zur ersten Taste. So war es beim Nachsprechen mit doppelter Schrift vor langen Sätzen. Eine Gruppe nur mit Namen, wie die Sätze einer Geschichte, darf höher sein.
- **Worauf achten:** Lange Texte in Absätze oder Sätze teilen. Liest die Vorlesefunktion viele Wörter am Stück, `SpokenStop` nehmen. Jede Seite auch mit dem längsten Inhalt und mit doppelter Schrift vorlesen lassen.
- Verweis: `SpokenStop` in `src/ui/kit.tsx`, `paragraphs` in `src/lib/licenses.ts`, [gestaltung.md](gestaltung.md)

### Eine Stimme braucht einen Satz, und ihre Prüfung ein zweites Paar Ohren (31.12.2026)
- **Unklar:** warum angetippte Wörter oft im falschen Ton klangen (飞机 wie fèi jì), obwohl derselbe Ton im Satz stimmt.
- **Jetzt bekannt:** Ganz allein spricht Kokoro ein Wort wie einen Ausruf, der am Ende abfällt. Erst mitten im Satz stimmen alle Töne. Der erste Weg dorthin klang nach der Messung fertig, trotzdem stand vor vielen Wörtern ein kurzes „äh“. Gemerkt hat es erst eine Spracherkennung.
- **Worauf achten:** Vor einem langen Lauf eine Zufallsprobe mit einer Prüfung ansehen, die auf anderem Weg misst als die eingebaute.
- Verweis: Issue #169, ADR 0005 (Nachtrag 31.12.), `tools/audio/wort.py`

### Die längste Antwort war meistens die richtige (31.12.2026)
- **Unklar:** ob man die Fragen zu den Texten auch beantworten kann, ohne den Text zu lesen.
- **Jetzt bekannt:** Ja. Beim Schreiben wird die richtige Antwort von selbst die genaueste, die falschen bleiben kurz („Tee“, „Brot“). Darum war sie bei 142 von 390 Fragen deutlich die längste. 131 falsche Antworten sind jetzt genauer, und die Länge verrät nichts mehr.
- **Worauf achten:** Falsche Antworten mit derselben Sorgfalt schreiben. Eine falsche Aussage bleibt falsch, wenn man eine Einzelheit ergänzt („Blumen“ wird „Blumen für den Balkon“).
- Verweis: Issue #170, `src/lib/__tests__/review-fixes.test.ts` „die richtige Antwort ist nicht an ihrer Länge zu erkennen“

### Prozente an frei gesetzten Flächen rechnet das Handy anders (31.12.2026)
- **Unklar:** warum die Fläche unter der Leiste mit „Nachsprechen“ auf dem Handy über den Knöpfen lag, obwohl drei Browser-Tests grün waren.
- **Jetzt bekannt:** Bei `position: 'absolute'` zählt React Native Prozente ohne den Innenabstand des Elternteils, der Browser mit (Belegt, Bild vom nachgebauten Handy). `top: '100%'` landete darum zu hoch.
- **Worauf achten:** Maße in Punkten angeben, zum Beispiel `bottom: -bottom, height: bottom`. Der Linter meldet solche Prozente. Eine Korrektur am Aufbau einer Seite immer auch auf dem Handy ansehen.
- Verweis: Issue #165, `src/ui/kit.tsx`, `eslint.config.js`

### Fenster reichen auf Android bis hinter die Leiste (31.12.2026)
- **Unklar:** warum im Wort-Fenster auf einem Handy mit drei Tasten der letzte Knopf ein Stück hinter der Leiste lag, obwohl `Modal` keine Durchsicht einschaltet.
- **Jetzt bekannt:** Seit der randlosen Darstellung schaltet React Native sie für jedes Fenster ein, auf jedem Android (Belegt, `ReactModalHostView.kt`, `isEdgeToEdgeFeatureFlagOn`). Mit Wischgesten ist die Leiste 24 dp hoch, da reichten feste 40 dp. Mit drei Tasten sind es 48 dp. Im Browser gibt Expo Router alle Ränder fest als 0 vor, kein Test konnte es sehen.
- **Worauf achten:** Unten in Fenstern und Seiten ohne unteren Rand `useRoomBelow` statt einer festen Zahl. Neue Fenster in `e2e/leiste.spec.ts` aufnehmen.
- **Dabei aufgefallen:** Die Abdunkelung hörte über dem Blatt auf. Auf Tablets blieb die Seite daneben hell, auf Handys sahen die runden Ecken eckig aus. Sie deckt jetzt das ganze Fenster ab. Der Knopf „Schließen“ für die Vorlesefunktion endet trotzdem am Blatt, denn deren Doppeltipp trifft die Mitte (Vermutung fürs iPhone aus dem Code von React Native).
- Verweis: Issue #165, `src/ui/layout.ts`

### Auf Android 7 gilt eine eingebaute Schrift nie als geladen (31.12.2026)
- **Unklar:** warum auf Android 7 jedes Symbol fehlte, obwohl die Schrift in der App steckt und alle anderen Texte stimmten.
- **Jetzt bekannt:** Der Baustein aus `@expo/vector-icons` fragt erst, ob die Schrift geladen ist, und zeichnet sonst nichts. `expo-font` sieht dafür im Ordner `fonts/` nach, und mit dem Schrägstrich am Ende liefert Android 7 eine leere Liste (Belegt, gemessen mit einer kleinen Test-App). Ein einfacher Text mit der Schrift genügt. Der erste Versuch half nicht: Er lag in `icon-set.android.tsx` neben `icon-set.ts`. Metro geht Endung für Endung durch und nahm still die Datei ohne „android“.
- **Worauf achten:** Eine Plattform-Datei braucht dieselbe Endung wie ihr Gegenstück, `tools/__tests__/plattform-dateien.test.mjs` passt auf. Was sich am Start ändert, auch auf dem ältesten erlaubten Android ansehen.
- Verweis: Issue #162, `src/ui/icon-set.android.ts`

### Wischen, das nur beim ersten Mal scheitert (31.12.2026)
- **Unklar:** warum der Klickweg auf dem iPad einmal auf „Lesen“ stehen blieb, obwohl danach 98 Wische hintereinander klappten.
- **Jetzt bekannt:** Es trifft nur das erste Wischen nach dem Start. Startet man die App vor jedem Wischen neu, geht es auf allen drei Geräten in 77 von 120 Fällen schief. Der Umblätterer des Pakets (`react-native-pager-view` 9, SwiftUI) landet zwei Seiten weiter oder bleibt dazwischen stehen. Eine gewöhnliche Scroll-Ansicht mit `pagingEnabled` traf auf allen drei Geräten jedes Mal (120 von 120).
- **Worauf achten:** Einen seltenen Fehler im selben Zustand wiederholen, in dem er auftrat, sonst misst man etwas anderes. `metro.config.js` tauscht nur auf iOS die Datei `./Pager` im Paket aus. Nach jedem Update von `expo-router` zeigt `tools/__tests__/reiter.test.mjs`, ob das noch greift.
- Verweis: Issue #161, `src/ui/scroll-pager.tsx`, `tools/iphone/dauerlauf/3-wischen.yaml`

### Eine Probe, die nie etwas prüfte (31.12.2026)
- **Unklar:** warum die Probe auf freien Platz vor dem Nachsprechen auf einem vollen Handy nichts merkte und jedes Mal 1 MB liegen ließ, obwohl ihr Test grün war.
- **Jetzt bekannt:** `File.write` gibt in SDK 58 ein Versprechen zurück, erst `writeSync` wartet. Der nachgebaute `File` im Test schrieb sofort und verdeckte das. Die Spracherkennung legt auf Android ihre Aufnahme im Zwischenspeicher an und stürzt ab, wenn das nicht geht (Belegt, `ExpoAudioRecorder.kt`).
- **Worauf achten:** Der Linter meldet jetzt jedes Versprechen, auf das niemand wartet (`no-floating-promises`). Ist es Absicht, gehört `void` davor. Was ein Handy braucht, im nachgebauten Handy prüfen, ein grüner Test mit nachgebauten Bausteinen reicht nicht.
- Verweis: Issue #162, `src/lib/mic-recorder.ts`, `eslint.config.js`

### Expo baut jedes installierte Paket in die App ein (31.12.2026)
- **Unklar:** warum in der App-Datei eine Schrift mit Symbolen von Google, ein Bild-Leser für AVIF und Bausteine von Jetpack Compose steckten, obwohl niemand sie benutzt.
- **Jetzt bekannt:** Expo nimmt jedes installierte Expo-Paket mit, auch wenn kein Code es nennt. Einige kamen gar nicht über `package.json`, sondern als freiwillige Begleiter von `expo-router` (`@expo/ui`, `expo-symbols`). `npm uninstall` lässt sie in `package-lock.json` stehen, erst ohne ihre Einträge dort sind sie weg.
- **Worauf achten:** `tools/__tests__/pakete.test.mjs` wird rot, wenn ein Paket ohne Grund dazukommt. Nach jeder Änderung an Paketen `tools/build-lizenzen.mjs` laufen lassen.
- Verweis: Issue #163

### Auf einem ganz vollen Android-Handy ging erst nichts mehr (31.12.2026)
- **Unklar:** was die App macht, wenn auf dem Handy gar kein Platz mehr frei ist.
- **Jetzt bekannt:** Sie stürzte beim Start ab, weil `expo-updates` seine Datenbank nicht öffnen kann und den Fehler nicht abfängt (Belegt, nachgestellt). Dazu fehlten Symbole, Schrift und Strichfolge: `Asset.downloadAsync()` kopiert auf Android jede Datei erst in den Zwischenspeicher (Belegt, `AssetModule.kt`). Die erste Lösung ließ die App starten, aber stumm und ohne Strichfolge: Mit `expo-dev-client` im Projekt hält sie sich ohne Updates für einen Entwickler-Bau und bekommt für ihre Dateien leere Adressen (Belegt, `UpdatesDevLauncherController.kt`).
- **Worauf achten:** Was beim Start auf das Handy schreibt, einmal auf einem wirklich vollen Gerät prüfen, und zwar jede Seite. Ob die Stimme läuft, sieht man auf keinem Bild, nur im Protokoll des Handys („Playback error“). Eine neue Schrift gehört in `app.json` und in `src/ui/font-files.ts`, ihr Name ist auf Android der Dateiname.
- Verweis: [ADR 0011](../docs/adr/0011-volles-handy.md), `modules/full-storage/`, `src/lib/strokes.ts`

### Beim Schreiben liegt selten nur ein Finger auf dem Glas (30.12.2026)
- **Unklar:** ob man am Tablet schreiben kann, während die Hand aufliegt. Alle Tests schrieben mit der Maus, und die hat nur eine Berührung.
- **Jetzt bekannt:** Nein, der Strich sprang zwischen Finger und Hand hin und her. `onResponderMove` kommt für jede Berührung auf dem Bildschirm, auch für eine neben dem Feld, und `locationX` gehört der ersten, die sich geändert hat. Und im Browser schob schon ein einzelner Finger die Seite weg, sobald sie auf einem kleinen Handy scrollen konnte.
- **Worauf achten:** Wer einem Finger folgt, merkt sich dessen `identifier` und sucht ihn in `changedTouches`. Felder zum Zeichnen brauchen im Browser `touchAction: 'none'`. Mehrere Berührungen spielt `e2e/robust.spec.ts` nach. Liegt die Hand auf einem Knopf, geht das Schreiben weiter nicht: Dann gehört die Geste dem Knopf.
- Verweis: Issue #159, `src/ui/write-pad.tsx`

### Auf dem iPhone entscheidet der oberste Bildschirm über die Uhr (30.12.2026)
- **Unklar:** warum Uhr und Akku nach „Dunkel“ mal weiß und mal schwarz waren.
- **Jetzt bekannt:** `<StatusBar>` wirkt auf dem iPhone nicht, sobald `react-native-screens` die Bildschirme zeichnet. Ohne eigene Angabe nimmt dessen Bildschirm je nach Zeitpunkt die Farbe der App oder die des Systems. Mit `statusBarStyle` in den `screenOptions` steht sie fest.
- **Worauf achten:** Wer „Dunkel“ prüft, muss das Gerät auf Hell stehen lassen und auch oben auf die Leiste sehen. `tools/iphone/uhr.py` misst das jetzt nach jedem Lauf.
- Verweis: Issue #157

### Wer beim Start auf etwas wartet, braucht einen Ausweg (30.12.2026)
- **Unklar:** warum die Web-Version auf einem nachgebauten iPhone weiß blieb, ohne Fehlermeldung.
- **Jetzt bekannt:** `useFonts` meldet im Browser nie mehr „geladen“, wenn eine einzige Schrift fehlt oder länger als zwölf Sekunden braucht, sondern nur `error`. Wir lasen nur `loaded` und zeigten bis dahin nichts. Mit einer festgehaltenen Schrift lässt sich das im Browser nachstellen.
- **Worauf achten:** Wo ein Bildschirm `null` zeigt, bis etwas geladen ist, muss er auch bei Fehler und nach kurzer Zeit weitergehen (`src/ui/fonts.ts`). Beim Testen die Schrift prüfen, die auf der Seite wirklich vorkommt: `document.fonts.check` meldet für unbenutzte Schriften „nein“.
- Verweis: Issue #156, `e2e/app.spec.ts`

### „Ungenau“ heißt bei Android bis zu eine Stunde (30.12.2026)
- **Unklar:** warum die Erinnerung im nachgebauten Handy zur eingestellten Uhrzeit nicht da war.
- **Jetzt bekannt:** Ohne das Recht für genaue Wecker hat ein Wecker ab Android 12 ein Fenster von einer Stunde (`dumpsys alarm`). Mit `setWindow` sind es zehn Minuten, dafür wartet er im Tiefschlaf des Handys. Wecker überstehen ein Update der App.
- **Worauf achten:** Was an einer Uhrzeit hängt, mit vorgestellter Uhr prüfen, auch direkt nach einem Update. Verweis: #153, ADR 0010

### Wer eine Beschriftung ändert, ändert auch den Klickweg (30.12.2026)
- **Unklar:** warum der Lauf auf den iPhones nach der Begrüßung stehen blieb, obwohl die App auf den Bildern richtig aussah.
- **Jetzt bekannt:** Der Knopf heißt für die Vorlesefunktion jetzt „HSK 1. Anfang: …“, der Klickweg suchte weiter „HSK 1“. Das fiel erst nach einer Dreiviertelstunde auf dem Mac auf.
- **Worauf achten:** Den Klickweg prüft jetzt `e2e/iphone-klickweg.spec.ts` im Browser. Erst wenn er dort durchläuft, einen Mac starten.

### Ein eigener Name ersetzt alles, was auf dem Knopf steht (30.12.2026)
- **Unklar:** warum die Vorlesefunktion bei vielen Zeilen nur den Titel sagte.
- **Jetzt bekannt:** `accessibilityLabel` an einem Knopf ersetzt auf Android den ganzen Inhalt, auch Untertitel und Lernstand. Der Name muss darum alles nennen (`spoken()` in `src/ui/kit.tsx`).
- **Worauf achten:** Große Schrift und kleine Handys lassen sich im Browser prüfen: `e2e/schrift.ts` stellt die Schrift so ein, wie Android 14 sie vergrößert. Lange Wörter trennt Android dabei selbst, der Browser nicht.
- Verweis: Issue #151, `e2e/vorlesen.spec.ts`, `e2e/schrift.spec.ts`, `e2e/groessen.spec.ts`

### Was nur manchmal schiefgeht, braucht viele Versuche (30.12.2026)
- **Unklar:** warum auf dem nachgebauten iPhone 17 die Startseite manchmal leer blieb, auf dem kleinen iPhone und dem iPad aber nie.
- **Jetzt bekannt:** Der Umblätterer der Reiter (`react-native-pager-view` 9) verliert beim Gleiten manchmal eine Seite. Das ist ein [bekannter Fehler](https://github.com/callstack/react-native-pager-view/issues/1202), ab 10.0.1 behoben. Expo SDK 58 bleibt bei 9.0.7, darum springt ein Tipp auf dem iPhone jetzt, statt zu gleiten. (Belegt: vorher in zwei Durchläufen etwa bei jedem fünften Wechsel leer, jetzt bei keinem von 180)
- **Worauf achten:** Einen seltenen Fehler erst zählen (180 Wechsel in einem Lauf), dann beheben und wieder zählen. Ein grüner Durchlauf beweist nichts. Beim Umstieg auf SDK 59 das Springen lassen: Mit 10.0.4 blieb beim Gleiten die Markierung in der Leiste stehen.
- Verweis: [iphone.md](iphone.md), Issue #149, `src/app/(tabs)/_layout.tsx`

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

---
stand: 2027-01-02
sicherheit: belegt
---

# Lessons Learned

Neueste oben. Je Eintrag: **Was war unklar** · **Was wir jetzt wissen** · **Worauf achten** · Verweis.

### Nur in Chrome geprüft heißt nur in Chrome heil (02.01.2027)
- **Unklar:** ob die Web-Version in Safari und Firefox genauso läuft wie in Chrome.
- **Jetzt bekannt:** Fast. Firefox wartete beim Nachsprechen endlos, weil es dort eine Spracherkennung gibt, die ohne Sprachpaket einfach schweigt. Im Unterbau von Safari 18.4 blieb eine Aufnahme stehen, in die die App vor dem Laden gesprungen war, allerdings nur unter Linux: In echtem Safari auf einem nachgebauten iPhone mit iOS 18.5 lief sie. Und ein Browser, der die Seite übersetzt, übersetzt auch das Chinesische.
- **Worauf achten:** Dass es eine Funktion gibt, heißt nicht, dass sie geht. Nachsehen, was danach wirklich passiert, und immer auch den Fall behandeln, dass gar nichts kommt. Nach Änderungen an Vorlesen oder Speicher die Web-Version in echtem Safari öffnen ([iPhone-Probe](iphone.md), `web`), auch bevor etwas ein Fehler für Nutzer heißt.
- Verweis: Issue #213

### Im Browser liegen die anderen Reiter daneben (02.01.2027)
- **Unklar:** warum die Seite „Lesen“ am Laptop manchmal verrutscht war, samt der Leiste unten.
- **Jetzt bekannt:** Die Seiten der vier Reiter liegen im Browser fertig nebeneinander, die unsichtbaren nur mit `aria-hidden`. Die Tabulator-Taste kommt trotzdem auf ihre Knöpfe, und der Browser schiebt sie ins Bild, auch aus einem Kasten mit `overflow: hidden`. Expo Router setzt dafür sonst `inert`, nur bei den Reitern nicht.
- **Worauf achten:** Was fertig, aber nicht zu sehen ist, bekommt im Browser `inert`. Liegt eine feste Leiste über einer Liste, braucht die Liste `aboveBar` (`src/ui/layout.ts`), sonst verschwindet der Rahmen der Tastatur dahinter. Ein `Pressable` nimmt im Browser die Tastatur immer an, auch mit `aria-hidden`: Eine Fläche nur für Maus und Finger ist ein `View` mit `onResponderRelease` (`src/ui/sheet.tsx`).
- Verweis: Issues #202 und #204

### Wer doppelt tippt, meint einmal (02.01.2027)
- **Unklar:** was passiert, wenn jemand aus Gewohnheit doppelt tippt, wie am Laptop auf ein Symbol.
- **Jetzt bekannt:** Wo derselbe Knopf an und aus schaltet, gar nichts: „Vorlesen“ ging an und gleich wieder aus. Und oft trifft der zweite Tipp schon etwas anderes, das nach dem ersten an derselben Stelle steht, etwa den dunklen Rand des Wort-Fensters. Eine Sperre am einzelnen Knopf hilft dagegen nicht, darum zählt die Stelle auf dem Glas.
- **Worauf achten:** Knöpfe aus `src/ui/kit.tsx` nehmen, sonst `counts` oder `useTap` (`src/ui/tap.ts`). Browser-Tests tippen schneller als jeder Mensch, und Playwright rollt zwischen zwei Klicks den nächsten Knopf oft genau unter dieselbe Stelle: `settle` oder `clickTimes` aus `e2e/seiten.ts` benutzen. Nicht jedes Ereignis nennt eine Stelle: Die Eingabetaste am Laptop kommt auf Reitern, Auswahlfeldern und Schaltern ganz ohne `nativeEvent` an, und der Knopf tat nichts.
- Verweis: Issues #198 und #200

### Ein schlafender Laptop sagt nicht Bescheid (02.01.2027)
- **Unklar:** was als Lernzeit zählt, wenn man den Laptop mitten in einer Geschichte zuklappt.
- **Jetzt bekannt:** Die App zog am Ende den Anfang von der Uhr ab. Im Schlaf geht die Uhr weiter, und ob die Seite vorher davon erfährt, hängt vom Browser ab. Kam die Meldung erst beim Aufklappen, zählten alle Stunden. Ein Lernabend über Mitternacht landete außerdem ganz beim neuen Tag, und die Serie konnte reißen. Und ein offener Laptop, von dem man weggeht, zählte einfach weiter: Er ist ja an und die Seite zu sehen (Issue #215). Nachgestellt im Test, nicht an einem echten Laptop.
- **Worauf achten:** Eine Dauer nie über längere Zeit als „Ende minus Anfang“ rechnen, sondern in kleinen Schritten mit Obergrenze (`src/ui/study-time.ts`). Im Browser auch fragen, ob noch jemand da ist (`src/ui/presence.web.ts`). Das Zuklappen ahmt `page.clock.fastForward` nach (Playwright), in den kleinen Tests `vi.setSystemTime`.
- Verweis: Issues #196 und #215

### Eine Erlaubnis kann später wieder weg sein (02.01.2027)
- **Unklar:** was mit der Erinnerung passiert, wenn man Benachrichtigungen im Handy später abschaltet.
- **Jetzt bekannt:** Nichts, und niemand erfährt es: Der Schalter stand weiter auf „an“, es kam aber keine mehr. Genauso nach dem Umzug auf ein neues Handy, denn die Sicherung bringt den Schalter mit, die Erlaubnis vielleicht nicht. Android hat außerdem zwei Stellen zum Abschalten: die ganze App und jeden Kanal einzeln.
- **Worauf achten:** Eine Erlaubnis nicht nur beim Einschalten prüfen, sondern bei jedem Zurückkommen, solange die Funktion an ist (`useReminderBlocked` in `src/ui/reminder.ts`).
- Verweis: Issue #195

### Eine andere Schriftgröße legt das Fenster neu an (02.01.2027)
- **Unklar:** was mit der offenen App passiert, wenn man im Handy die Schrift größer stellt.
- **Jetzt bekannt:** Hell und Dunkel, Drehen und Tastatur erledigt die App selbst. Bei Schriftgröße, Anzeigegröße und Sprache wirft Android das Fenster weg und legt ein neues an, das Programm läuft weiter. Expo Router begann dann wieder auf der Startseite. (Belegt, nachgebautes Handy)
- **Worauf achten:** Womit die App anfängt, bestimmt `src/ui/start-link.ts`. Im nachgebauten Handy prüfen mit `adb shell settings put system font_scale 1.3`, während eine Geschichte offen ist.
- Verweis: Issue #194

### Im Browser läuft die App auch zweimal (02.01.2027)
- **Unklar:** was passiert, wenn die Web-Version am Laptop in zwei Fenstern offen ist, etwa in einem Reiter noch von gestern.
- **Jetzt bekannt:** Jedes Fenster hatte nur den Lernstand, den es beim Öffnen gelesen hat, und schrieb ihn beim nächsten Speichern ganz zurück. Ein Blick in das alte Fenster und „Zurück“ genügten, dann war weg, was im neuen gelernt wurde. Der Browser meldet jede Änderung allen anderen Fenstern (`storage`), ein schlafender Reiter erfährt sie aber vielleicht erst beim Zurückkommen.
- **Worauf achten:** Was die App im Kopf behält und wieder speichert, muss sie im Browser neu lesen, wenn ein anderes Fenster es ändert: `kv.watch` in `src/lib/kv.web.ts`.
- Verweis: Issue #193

### „Zurück“ braucht immer ein Ziel (02.01.2027)
- **Unklar:** was „Zurück“ tut, wenn unter einer Seite keine andere liegt, etwa nach dem Neuladen im Browser oder über einen Link.
- **Jetzt bekannt:** `router.back()` tut dann nichts, ohne Fehlermeldung: „Fertig“ nach dem Schreiben war eine tote Taste. Die Zurück-Taste des Handys verließ die App, obwohl der Pfeil oben zur Startseite führt, und in der Einführung schloss sie die App, statt zurückzublättern.
- **Worauf achten:** Nie `router.back()` allein, sondern `goBack()` aus `src/ui/back.ts`. Im Test auch die letzte Taste einer Übung drücken: Browser-Tests öffnen jede Seite direkt, dort liegt nie etwas darunter.
- Verweis: Issue #192

### Den Ton hält nicht immer die App an (02.01.2027)
- **Unklar:** was passiert, wenn beim Vorlesen das Telefon klingelt.
- **Jetzt bekannt:** Ein Anruf, Musik aus einer anderen App oder abgezogene Kopfhörer halten den Ton von außen an. Die App bekommt nur `playing: false` mit, zeigte weiter „Pause“ und ließ den Bildschirm an. Beim Zurückkommen startet `expo-audio` den Ton von selbst wieder.
- **Worauf achten:** Wer Ton abspielt, meldet sich mit `useSoundCut` an (`src/ui/sound-cut.ts`). `pause()` allein reicht nicht: Auf dem iPhone redet der Spieler später trotzdem weiter, er muss weg (`remove()`). Im Browser stellt das ein `audio.pause()` von außen nach (`e2e/unterbrochen.spec.ts`).
- Verweis: Issue #190

### Ausgeschaltet, und trotzdem kam noch etwas (02.01.2027)
- **Unklar:** ob „Aus“ bei der Erinnerung immer aus heißt.
- **Jetzt bekannt:** Nicht, wenn man schnell ist. Planen löscht erst alles und legt dann sieben Termine an, jeden Schritt einzeln. Wer dazwischen ausschaltet, dessen Löschen läuft mittendrin, und der Rest kommt danach noch dazu.
- **Worauf achten:** Was erst aufräumt und dann neu anlegt, läuft nacheinander (`src/ui/reminder.ts`). Im Test zweimal ohne Pause aufrufen.
- Verweis: Issue #185, [ADR 0010](../docs/adr/0010-puenktliche-erinnerung.md)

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
- **Worauf achten:** Was auf ein Tippen folgt, mit vollem Lernstand messen und eine eigene, enge Grenze setzen. Erst die Anzeige, dann die Liste (`useDeferredValue`). Nach einem Sprung im SDK nachsehen, ob Einstellungen fürs Tempo noch wirken. Die Zeit auf der Seite selbst messen (`untilSeen` in `e2e/leistung.spec.ts`): `expect` sieht nur nach 100, 350, 850 und 1.850 ms nach, dieselbe Seite kam so mal auf 0,8 und mal auf 1,5 Sekunden.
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

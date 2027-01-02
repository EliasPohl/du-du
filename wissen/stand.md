---
stand: 2027-01-02
sicherheit: belegt
---

# Stand

**Stand 02.01.2027** (Belegt, geprüft mit `npm run check` und `npm run e2e`)

## Fertig
- Quellen und Lizenzen mit vollen Lizenztexten unter „Ich“ (29.12.). Kommt ein Paket dazu: Export mit `--source-maps`, dann `node tools/build-lizenzen.mjs <Ordner>`.
- Alle Bildschirme: Einstieg mit HSK-Stufe, Lesen (Pinyin in drei Stufen, Vorlesen langsam und normal, Wortkarte),
  Nachsprechen mit Prozentzahl unter jedem Zeichen (vier Stufen, ADR 0003), Quiz, Wörterliste nach Stufe und Thema, Wiederholen (FSRS, zwei Knöpfe),
  Stand und Einstellungen.
- 5.363 HSK-Wörter (HSK 3.0, Stufe 1–6), alle mit kurzer, eigener deutscher Bedeutung (`tools/de-overrides.json`, #174), 14 Themenfelder.
- 180 Lesetexte „Familie Wang“: HSK 1 bis 6 je 30. Jedes Siegel-Zeichen nur einmal. Mehrdeutige Zeichen mit fester Lesart (`种|zhòng`, `过|guò`). Pinyin je Wort aus dem Wörterbuch, Sandhi für 一 und 不, Partikeln neutral.
- Alle Geschichten Korrektur gelesen (29.12., #134): 75 berichtigt. Namen stehen im Pinyin groß (`tools/eigennamen.txt`, fehlt einer, bricht der Bau ab), bei unklarer Silbengrenze mit Apostroph („Xī’ān“). Die Schrift Figtree hat jetzt alle Buchstaben mit Tonzeichen (`tools/add-pinyin-letters.py`), `check-font` prüft das.
- 15 Sagen und Fabeln als eigenes Thema (HSK 2: 2, HSK 3: 5, HSK 4: 5, HSK 5: 3), z. B. 井底之蛙 und 愚公移山, zusammen 195 Texte. HSK 1 und 6 haben noch keine.
- Vorlese-Stimme: alle Sätze und alle 5.869 Wörter als Aufnahme (Wörter in einer Sammeldatei je Stimme), Frau (57) oder Mann (60) wählbar, Opus (Kokoro, `tools/audio/`), Handy-Stimme nur als Rückfall. „Langsam“ seit 23.12. von Kokoro selbst langsam gesprochen (0,6, je Text eine Datei, eigene Zeitmarken, `make-slow.py`), weil Dehnen nie ganz sauber klang. Seit 29.12. spricht die Stimme genau das Pinyin über den Zeichen (`tools/audio/phones.py`, #134). Seit 1.1.2027 steht ein einzelnes Wort beim Aufnehmen mitten in einem Satz und wird herausgeschnitten (`wort.py`, #169), und langsame Sätze sind ohne „äh“ (`satz.py`, #172). (ADR 0005)
- Größe: APK 96,7 MB (23.12. vormittags), danach nur noch 64-Bit und gepacktes JS-Bundle, gemessen 84,4 MB (ADR 0001). Jede APK läuft vor dem Release im Emulator (`tools/apk-starttest.py`). Messen: Workflow „APK-Größe messen“. Seit #51 nur noch normale Aufnahmen (langsam = Abspieltempo), jeder neue Text kostet etwa 0,15 MB Audio für beide Stimmen.
- Strichfolge für alle 1.892 Zeichen der App im Wort-Fenster (Lektion und Wortliste), offline. (ADR 0006)
- Die App selbst lief am 30. und 31.12.2026 auf zwei nachgebauten iPhones und einem iPad (Workflow „iPhone-Probe“, [iphone.md](iphone.md), #149). Einen Download fürs iPhone gibt es nicht.
- Web-Vorschau für iPhone-Tester auf GitHub Pages (https://eliaspohl.github.io/du-du/, Workflow „Web-Vorschau“) mit Feedback-Bildschirm (Text, Diktat, Teilen oder GitHub-Issue), auch unter „Ich“.
- Laptop-Ansicht der Web-Version (ab 1000 px Fensterbreite): Menü links, zwei Spalten, Wort neben dem Text, Tastenkürzel, eigene Aufnahme in Chrome (ADR 0009, `e2e/laptop.spec.ts`). Lernstand je Browser, kein Abgleich mit dem Handy. In zwei Fenstern gilt immer der neueste Stand (#193). Am 2.1. zum ersten Mal auch in Firefox, in Safaris Unterbau und in echtem Safari auf einem Mac geprüft (#213).
- Download-Seite für den QR-Code: https://eliaspohl.github.io/du-du/app/ führt immer zur neuesten APK (`tools/download-page.mjs`).
- Wortlisten in „Wörter“ und „Schreiben“ alphabetisch nach Pinyin (Feedback #95, `src/lib/order.ts`); lange Listen laden beim Scrollen nach, Pfeil und Tab-Antippen bringen nach oben (#101).
- Wortliste: Übersicht mit „Dein Stand“ (sicher, am Lernen, offen, antippbar als Filter) und Themen-Kacheln mit Fortschritt. Unter „Ich“ (früher „Stand“) Wortschatz je HSK-Stufe und Verlauf der letzten Tage.
- Wischen zwischen den vier Tabs Lesen, Wörter, Schreiben, Ich (Android und Web auf Touch-Geräten), dezente Rückmeldung beim Drücken (ADR 0007).
- Zeichen schreiben: eigene Übung, Strich für Strich mit Stift oder Finger, Prüfung pro Strich offline (ADR 0008).
- Große Bildschirme: Inhalt als mittige Spalte (höchstens 720 dp), auch Wort-Fenster.
- Feinschliff nach Vorbild der Marktführer (#93): Bildschirm bleibt beim Vorlesen und Zuhören an (expo-keep-awake), Lautsprecher auf der Wiederholungs-Karte, Übersetzung je Satz per Symbol auf- und zuklappbar, keine Null-Zahlen unter „Ich“.
- Tägliche Erinnerung unter „Ich“ (lokal, aus bis eingeschaltet, 8/12/18/20 Uhr, keine nach dem Lernen); `expo-notifications` ist nativ, braucht neue APK. Seit #153 mit zweitem Wecker höchstens zehn Minuten zu spät, nach einem Flug bleibt sie bei ihrer Uhrzeit, und wer sie ausschaltet, bekommt keine mehr (ADR 0010).
- Fehlerseite statt leerem Bildschirm, wenn ein Bildschirm hakt (#97). Wortreihenfolge nach Pinyin wird beim Bauen berechnet (`assets/data/abc.json`).
- „Zufällig“ auf der Startseite bringt bei jedem Antippen eine andere Geschichte (23.12.).
- Ich-Bereich ruhiger (Feedback 18.12. abends): Auswahl springt sofort und ohne Nachfedern, keine Vibration beim Antippen, ganzer Verlauf als eigene Seite, Hell/Dunkel/Automatisch wählbar.
- Kurze Einführung (5 Seiten, mit Schreiben) nach der Stufenwahl, unter „Ich“ wieder aufrufbar.
- Mitlesen beim Vorlesen: Zeitmarken je Wort aus den Aufnahmen (ADR 0005, Nachtrag).
- Icon „rotes Siegel 读“, Startbildschirm.
- Neue Oberfläche nach `wissen/gestaltung.md`: Symbole, Figtree, 48-dp-Knöpfe, Zurück-Knopf, Leerzustände, Dunkelmodus.
- Eigener Charakter: Schriftzeichen in Noto Serif SC, Siegelbuch auf der Startseite, Stempel beim Abschluss.
- Ruhige Oberfläche nach Material 3: Flächen statt Ränder, flache Knöpfe, gleitende Auswahl, Werkzeugzeile in der Lektion.
- Prüfungen: Lint, Typen, 265 Unit-Tests mit Mindestabdeckung, Inhaltsprüfung, Wissensprüfung, Android-Bundle,
  167 Playwright-Tests; Lint ohne Warnungen (`--max-warnings 0`). GitHub Actions, Pre-Push-Hook.
- Gesamt-Review (#115): Bedeutungen für alle Wörter der Geschichten (`tools/gloss-extra.txt`), Quiz gemischt, Lernzeit und Tageswechsel richtig, Nachsprechen robuster.

## Nächste Schritte
1. Neue APK (Budget 100 MB, geschätzt rund 97 MB): auf echtem Handy prüfen: „Langsam“ (Satzanfang deutlich, besonders Männerstimme? Mitlesen, Sprung zum Satz), Erinnerung (Erlaubnis, kommt sie zur Uhrzeit, nach Neustart), Wischen, Wort-Sammeldatei (Springen), Strichfolge.
2. Weitere HSK-6-Texte (Ziel 20), danach per Update 30 bis 40 Texte je Stufe. Hermes-Bundle 7,74 MB von 8 MB (195 Texte), jeder Text kostet rund 0,007 MB Bundle und 0,13 MB Audio. Ab 40 Texten je Stufe Sätze in Dateien auslagern (ADR 0005).
3. Bestätigte Gestaltung in `wissen/guidelines/app-design-referenzen.md` und im Brain eintragen.
4. Nächste Version für Papas Handy (Workflow `apk-lokal.yml`, sobald Elias „Release“ schreibt). Die letzte ist vom 30.12.2026, 14:28 Uhr, mit allem bis #151. Seitdem behoben: Erinnerung kommt pünktlicher und stapelt sich nicht mehr (#153), Start auf einem vollen Handy (#162), Symbole auf Android 7, Knöpfe hinter den drei Tasten, Schatten unter der Leiste und Fenster auf Tablets (#165), doppelte Übersetzungen (#166), ganze Sätze für die Vorlesefunktion, Fragen ohne verräterische Länge (#170), Stern in der Wortliste auch mit VoiceOver, Wörter im richtigen Ton (#169), Langsam ohne „äh“ (#172), jede Bedeutung auf Deutsch (#174), schnelleres Speichern mit Tausenden Wörtern (#175), schnellere Suche, Verlauf und Reiter (#181), Geschichten öffnen sich sofort (#183), Erinnerung nach einem Flug zur richtigen Uhrzeit (#185), Vorlesen hört bei Anruf und Musik mit auf (#190), Zurück-Taste führt immer erst zur Startseite (#192), die Seite bleibt nach dem Ändern der Schriftgröße offen (#194), die Erinnerung sagt, wenn das Handy sie sperrt (#195), ein zugeklappter Laptop zählt nicht als Lernzeit (#196).
5. Vorschläge aus der [Best-Practice-Recherche](recherchen/2026-12-18-best-practices.md): Hinweis „Neue Version bereit“, Zurückrollen von Updates dokumentieren. Die Schriften stecken auf Android seit ADR 0011 fest in der App.

## Offen
- Laptop: Nachsprechen und „Mich anhören“ mit echter Stimme in Chrome auf Papas Laptop prüfen (bisher nur mit nachgestellter Erkennung und künstlichem Mikrofon getestet).
- Lernstand zwischen Handy und Laptop übertragen: noch nicht entschieden.
- Papa: etwa HSK 3 bis 4, Samsung Galaxy mit Stift (vermutlich S25 Ultra). Schreiben mit S Pen auf dem echten Gerät prüfen.

# ADR 0009: Laptop-Ansicht der Web-Version

Stand: 2.1.2027 · Status: angenommen (Issue #126, Nachtrag Issue #213)

## Anlass
Papa soll Dúdu auch am Laptop nutzen. Die Web-Version lief dort schon, aber als 720 px schmale Handy-Spalte: Tab-Leiste unten, Wort-Fenster über dem Text, Schreibfeld nur 220 px bei 650 px Fensterhöhe, keine Tastatur, „Mich anhören“ ohne Funktion.

## Entscheidung
- **Eine Web-Version, eine Adresse.** Die Aufteilung richtet sich nach der Fensterbreite (`src/lib/layout.ts`): ab 1000 px Menü links und zwei Spalten, ab 1180 px in der Lektion zusätzlich das Wort neben dem Text. Darunter wie auf dem Handy.
- **Nur im Browser.** In der App auf dem Handy bleibt alles gleich, auch quer.
- **Tastatur:** Leertaste ist die Hauptaktion (vorlesen, aufnehmen, aufdecken), Pfeile wechseln den Satz, 1 und 2 bewerten wie bei Anki. Bei den Fragen nach einer Geschichte wählen 1 bis 4 eine Antwort, und die Leertaste führt weiter (Issue #206). Auf der Seite mit dem Siegel tut sie nichts, damit niemand aus Versehen daran vorbeieilt. Kürzel schweigen beim Tippen und in Fenstern; ein mit Tab angesteuerter Knopf behält die Leertaste (`src/ui/layout.ts`).
- **Eigene Aufnahme:** `MediaRecorder` läuft neben der Spracherkennung (`src/lib/mic-recorder.web.ts`), nur in Chromium-Browsern am Rechner. Sie bleibt im Speicher des Browsers.
- **Empfohlener Browser: Google Chrome.** Firefox hört nicht zu (Nachtrag unten), Edge meldete 2026 monatelang Netzwerkfehler ([Microsoft-Forum](https://techcommunity.microsoft.com/discussions/edgeinsiderdiscussions/web-speech-api-not-working-in-edge-v-147/4514880)). Die Fehlertexte sagen das.

## Alternativen
- Eigene Desktop-App (Electron, Tauri): zweites Projekt mit Installation, bringt für Papa nichts zusätzlich.
- Handy-Spalte nur breiter ziehen: Zeilen zu lang, Wege mit der Maus weit.

## Folgen
- Der Lernstand liegt je Browser (localStorage). Handy und Laptop gleichen sich nicht ab.
- Die Web-Version braucht Internet, die Spracherkennung läuft beim Anbieter des Browsers.
- Neue Bildschirme brauchen auch ein Bild bei 1366 × 650 und einen Test in `e2e/laptop.spec.ts`.

## Nachtrag 2.1.2027: Safari und Firefox (Issue #213)
Bis dahin liefen alle Tests nur in Chrome. Jetzt einmal auch in Firefox 162 und in Safaris Unterbau (WebKit 27.2), dazu in echtem Safari auf einem Mac ([iPhone-Probe](../../wissen/iphone.md), `-f 'inputs[wege]=web'`).

- **Firefox hört nicht zu, und die App sagt das gleich.** Seit Fassung 160 gibt es dort am Computer zwar eine Spracherkennung, aber erst, wenn die Seite ein Sprachpaket geladen hat ([Firefox 160](https://developer.mozilla.org/en-US/Firefox/Releases/160), [MDN](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/install_static)). Ohne das kommt nach dem Start keine Meldung, und die App wartete endlos. Darum zählt nur `webkitSpeechRecognition` (Chrome, Edge, Safari; `src/lib/recognizer.web.ts`). Wer nichts sagt und aufhört, liest jetzt „Ich habe nichts gehört“.
- **Erst abspielen, dann springen.** `play()` bleibt im selben Tipp, sonst verbietet Safari den Ton. Gesprungen wird, sobald der Browser die Aufnahme kennt (`src/lib/playback.web.ts`). Vorher gesprungen stand WebKit 18.4 unter Linux still, in dem man ohne Mac testen kann. Echtem Safari ist es egal: Auf einem nachgebauten iPhone mit iOS 18.5 lief beides.
- **Der Browser soll den Lernstand behalten.** Nach dem ersten Speichern bittet die App einmal je Besuch darum (`navigator.storage.persist()`), nicht in Firefox, denn der fragt mitten im Lernen nach. Safari 27.2 auf einem Mac sagte nein. Safari löscht außerdem, was eine Seite gespeichert hat, wenn man es sieben Tage benutzt, ohne die Seite anzutippen ([WebKit](https://webkit.org/tracking-prevention/), [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)). Für eine App auf dem Home-Bildschirm gilt das nicht, auf dem iPhone also immer dorthin legen. Chrome am Laptop löscht so nichts.
- **Kein Browser bietet an, die App zu übersetzen** (`tools/web-pages.mjs`). Er würde auch das Chinesische übersetzen.

## Lessons Learned
- Siehe [lessons-learned.md](../../wissen/lessons-learned.md), Eintrag vom 25.12.

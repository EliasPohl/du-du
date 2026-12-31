# ADR 0011: Die App läuft auch auf einem ganz vollen Handy

Stand: 31.12.2026 · Status: vorgeschlagen (umkehrbar)

## Anlass
Auf einem Android-Handy ganz ohne freien Platz startete die App nicht mehr, nachgestellt am 31.12.2026 (Android 14): `expo-updates` öffnet
beim Start seine eigene Datenbank, kann dort nichts schreiben, und niemand fängt den Fehler ab (`StartupProcedure.run`). Liefe sie, fehlten
alle Symbole, die eigene Schrift und die Strichfolge: Android kopiert mitgelieferte Dateien vor dem Lesen, und dafür fehlt der Platz.

## Entscheidung
- **Ohne Platz ohne Updates:** Der kleine Baustein `modules/full-storage` schreibt beim Start zur Probe 1 MB. Geht das nicht, bleibt
  `expo-updates` für diesen einen Start aus, und die App nimmt den Stand aus der APK. Dafür nutzt er den Schalter `useDeveloperSupport`
  von `UpdatesController.initialize`. Einen eigenen hat das Paket zur Laufzeit nicht. Weil `expo-dev-client` im Projekt steckt, hält sich
  die App dann für einen Entwickler-Bau und bekäme für jede mitgelieferte Datei eine leere Adresse: Stimme und Strichfolge blieben weg.
  Darum sagt der Baustein ihr danach mit `setIsUsingEmbeddedAssets`, dass die Dateien in der APK liegen.
- **Schriften und Symbole stecken auf Android fest in der App** (`expo-font` in `app.json`). Auf dem iPhone und im Browser lädt die App sie
  weiter beim Start: Dort gibt es das Problem nicht, und auf dem iPhone heißen fest eingebaute Schriften anders als ihre Datei.
- **Strichfolge:** Scheitert die Kopie, liest `src/lib/strokes.ts` die Datei direkt aus der App.
- **Nachsprechen:** Die Spracherkennung schreibt ihre Aufnahme in den Zwischenspeicher und fängt nicht ab, wenn sie die Datei dort nicht anlegen
  kann. Passt eine Probe von 1 MB nicht mehr hin (`roomToRecord`), hört die App ohne Aufnahme zu.

## Alternativen
- **Updates ganz abschalten:** Dann käme jede Verbesserung nur noch als neue APK aufs Handy. Elias wollte beides (ADR 0001).
- **`expo-updates` ändern** (Patch): bricht bei jeder neuen Fassung.
- **Freien Platz beim System erfragen:** Ein volles Handy nennt noch 16 MB, die nur Android selbst nutzen darf.
- **Platz auf Vorrat belegen** und im Notfall freigeben: Den holt sich womöglich eine andere App.

## Folgen
- Geprüft am 31.12.2026 im nachgebauten Handy (Android 14) ganz ohne freien Platz: Start, Vorlesen, Strichfolge, Geschichte und „Ich“ gehen,
  kein Absturz. Ob die Stimme wirklich spielt, zeigt nur das Protokoll des Handys (keine Zeile „Playback error“), kein Bild.
- Der Baustein kommt nur mit einer neuen APK aufs Handy.
- Auf einem vollen Handy steht unter „Ich“ „Version dev“ statt der Nummer, denn die kommt von `expo-updates`.
- Der Lernfortschritt lässt sich ohne Platz weiter nicht speichern.
- `tools/__tests__/full-storage.test.mjs` prüft nach jedem Update von Expo, dass der Schalter noch tut, was der Baustein braucht. Fängt
  Expo den Fehler einmal selbst ab, kann der Baustein weg.

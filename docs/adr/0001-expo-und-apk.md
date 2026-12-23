# ADR 0001: Expo, Android-APK und Updates ohne Play Store

Stand: 15.12.2026 · Status: angenommen

## Anlass
Die App soll bis 24.12. auf einem Android-Handy laufen, später auch iOS. Play Store vorerst nicht gewünscht.

## Entscheidung
Expo SDK 58 mit Expo Router und TypeScript. Verteilung als signierte APK über EAS Build, Updates über EAS Update
(Kanal je Profil, `runtimeVersion` nach App-Version). Kein Login, kein Server; Daten im Gerät (expo-sqlite kv-store).

## Alternativen
- Flutter: kein Vorteil für Sprache und TTS, weniger Vorwissen.
- Native Android: kein iOS ohne Neubau.
- Play Store sofort: Prüfung und Aufwand vor Weihnachten unnötig.

## Folgen
- Spracherkennung braucht einen Development Build, nicht Expo Go.
- Ab 2027 verlangt Android weltweit eine Entwickler-Verifizierung auch für APKs außerhalb des Stores; das kostenlose Hobby-Konto erlaubt bis zu 20 Geräte (Belegt, [Android Developers Blog](https://developer.android.com/blog/posts/android-developer-verification-rolling-out-to-all-developers-on-play-console-and-android-developer-console), Stand 18.12.2026; siehe [Recherche](../../wissen/recherchen/2026-12-18-best-practices.md)).

## Lessons Learned
Siehe [wissen/lessons-learned.md](../../wissen/lessons-learned.md) (Expo-Server in der Cloud gesperrt).

## Nachtrag 16.12.2026: Größe der APK
Gemessen mit dem Workflow „APK-Größe messen“: 112 MB, davon 96 MB native Bibliotheken für vier Prozessortypen (x86 und x86_64 nur für Emulatoren). Der Play Store würde je Gerät aufteilen, eine APK nicht. Darum über `expo-build-properties`: `buildArchs` nur armeabi-v7a und arm64-v8a (32-Bit bleibt drin, falls das Handy des Vaters älter ist), `useLegacyPackaging` packt die Bibliotheken. Minify (R8) bewusst noch nicht: spart nur wenige MB und lässt sich ohne Testgerät schwer absichern.

Ergebnis (16.12.2026, Build 43dca45a mit Strichfolge und HSK 5): **51,0 MB** Download, 90,1 MB entpackt. Größte Teile: Android-Ressourcen (vor allem Aufnahmen) 19,5 MB, Bibliotheken arm64 9,1 MB und armeabi-v7a 8,0 MB, JS-Bundle und Daten 5,9 MB, dex 5,8 MB, Schriften 2,0 MB.

## Nachtrag 23.12.2026: nur 64-Bit, JS-Bundle gepackt
- **Anlass:** Elias möchte die App kleiner. Gemessen an der APK vom 23.12. (96,7 MB): Aufnahmen 58,5 MB, Bibliotheken arm64 9,2 MB und armeabi-v7a 8,0 MB, JS-Bundle 7,15 MB (ungepackt), dex 6,2 MB. Die Aufnahmen bleiben unangetastet, weil Elias den Klang ganz sauber möchte.
- **Entscheidung:** `buildArchs` nur noch arm64-v8a (Zustimmung Elias, 23.12.); auf 32-Bit-Handys lässt sich die APK nicht installieren. `enableBundleCompression` packt das JS-Bundle (7,15 → 2,8 MB).
- **Folgen:** Das gepackte Bundle wird beim Start einmal in den Arbeitsspeicher entpackt, statt direkt aus der Datei eingeblendet zu werden (React Native, `ReactExtension.kt`). Wer doch 32-Bit braucht: `armeabi-v7a` in `app.json` wieder eintragen und neu bauen, oder die APK `apk-20261223-1100-a95e3ec` nehmen.
- **Ergebnis:** 84,4 MB statt 96,7 MB (Lauf 51327533814), Update über die vorige APK im Emulator bestanden. Startzeit im Emulator, je 18 Starts im Wechsel auf demselben Rechner: Median 5,6 s vorher, 5,9 s nachher bei Streuung von 5,1 bis 10,0 s (Lauf 51336214900). Auf dem Handy, das viel schneller startet, ist der Unterschied vermutlich nicht spürbar (Vermutung, nicht gemessen).
- **Absicherung:** Jede APK läuft vor dem Release im Android-Emulator (`tools/apk-starttest.py`): Update über die vorige APK, Lernstand noch da, Geschichte öffnen, vorlesen, dreimal neu starten. Mikrofon und Spracherkennung prüft er nicht.
- **Weiter offen:** R8 (rund 3 MB dex, Vermutung) erst nach einem Test auf einem echten Gerät.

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
- Ab 2027 verlangt Android eine Entwickler-Verifizierung auch für APKs außerhalb des Stores (Allgemein; vor dem Release prüfen).

## Lessons Learned
Siehe [wissen/lessons-learned.md](../../wissen/lessons-learned.md) (Expo-Server in der Cloud gesperrt).

# ADR 0010: Zweiter Wecker für eine pünktliche Erinnerung

Stand: 30.12.2026 · Status: angenommen

## Anlass
Im nachgebauten Handy kam die Erinnerung für 21 Uhr erst um 22 Uhr. `expo-notifications` plant ohne das Recht für genaue Wecker mit
`setAndAllowWhileIdle`, und Android darf so einen Wecker ab Version 12
[bis zu eine Stunde später](https://developer.android.com/develop/background-work/services/alarms) auslösen.

## Entscheidung
- **Zwei Wecker je Termin.** Der von Expo bleibt, wie er ist: Er löst auch aus, wenn das Handy tief schläft (Doze). Dazu kommt einer mit
  `AlarmManager.setWindow` und zehn Minuten Fenster. Er wartet, solange das Handy tief schläft, ist sonst aber pünktlich. Wer zuerst
  kommt, zeigt die Erinnerung und löscht den anderen.
- **Eigener Baustein** `modules/on-time-reminder` (rund 90 Zeilen Kotlin, kein neues Paket, keine neue Berechtigung). Er nutzt die Stelle,
  die Expo dafür vorsieht: Expo sucht den Empfänger mit der höchsten Priorität und stellt den eigenen auf -1. Zeigen, Antippen und
  Speichern macht weiter Expo.
- **Nur ein Empfänger in der App:** `plugins/on-time-reminder.js` nimmt den von Expo heraus. Wecker überstehen ein Update der App. Die aus
  einer älteren Fassung kämen sonst noch beim alten Empfänger an, und die Erinnerung erschiene doppelt (so gesehen im ersten Versuch).
- **Nie ein Stapel:** Wer ein paar Tage Pause macht, fand für jeden Tag eine eigene Erinnerung in der Leiste. Jetzt steht die neue an der
  Stelle der alten, denn der Baustein zeigt sie unter dem Teil der Kennung vor dem @ (`erinnerung@2026-12-31`). Wer die App öffnet, nimmt
  sie weg (`src/ui/reminder.ts`). Auf dem iPhone geht nur das Wegnehmen, dort fasst das System die Meldungen selbst zusammen.
- **Nur einzelne Termine** (`DATE`). Etwas anderes plant die App nicht (`src/ui/reminder.ts`).
- Vor Android 12 plant Expo schon auf die Minute genau, dort ändert sich nichts. Auf dem iPhone auch nicht.

## Alternativen
- **Recht für genaue Wecker:** Dagegen hat sich Elias schon am 18.12.2026 entschieden.
- **Nur `setWindow`:** Liegt das Handy abends eine Stunde still, wartet der Wecker, bis es jemand in die Hand nimmt.
- **Früher planen:** Dann käme die Erinnerung manchmal zu früh.
- **`expo-notifications` ändern** (Patch): bricht bei jedem Update.

## Folgen
- Der Baustein kommt nur mit einer neuen APK aufs Handy, nicht mit einem Update über Expo. Auf einem echten Handy ist er noch nicht geprüft.
- **Gemessen im nachgebauten Handy** (Android 14, Uhr vorgestellt): Die Erinnerung für 20 Uhr kam spätestens um 20:10 Uhr und genau
  einmal. Im Tiefschlaf kam sie nach einer Stunde, auch genau einmal. Nach einem nachgestellten Neustart sind alle Wecker wieder da, und
  wer die Erinnerung ausschaltet, löscht alle.
- `tools/__tests__/on-time-reminder.test.mjs` prüft nach jedem Update von Expo, dass der eigene Empfänger noch vor dem von Expo steht.

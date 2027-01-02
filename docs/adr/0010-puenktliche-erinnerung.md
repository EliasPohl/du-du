# ADR 0010: Zweiter Wecker für eine pünktliche Erinnerung

Stand: 02.01.2027 · Status: angenommen, am 01. und 02.01.2027 um die Zeitzone ergänzt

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
- **Nur einzelne Termine**, nie etwas, das sich wiederholt (`src/ui/reminder.ts`).
- Vor Android 12 plant Expo schon auf die Minute genau, dort ändert sich nichts. Das iPhone ist von sich aus pünktlich und braucht keinen
  zweiten Wecker.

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

## Nachtrag 01.01.2027: nach einem Flug (Issue #185)
Ein Termin ist ein fester Augenblick. Nach der Landung in China käme die Erinnerung für 18 Uhr dort um 1 Uhr nachts. Liegt die App noch im
Hintergrund, hilft auch das Öffnen nicht: Hermes liest die Zeitzone nur einmal je Start („this cache does not automatically detect changes to
the system timezone“, `hermes-interfaces.h`), sie sagt dann morgens „Guten Abend“ und plant weiter nach der Uhr von zu Hause.

- **Der Baustein hört auch auf `TIMEZONE_CHANGED`.** Android schickt das
  [auch Apps, die gerade nicht laufen](https://developer.android.com/guide/components/broadcast-exceptions). Jeder Termin trägt seine Uhrzeit bei
  sich (`clockTime` in `src/lib/reminder.ts`, „2027-01-02T18:00“), und der Baustein macht daraus beim Planen und nach der Meldung den Augenblick am
  Ort. Zuerst merkte er sich stattdessen, in welcher Zeitzone geplant wurde. Auf einem langsamen Handy kam die Meldung aber mitten im Planen, und die
  restlichen Termine landeten wieder auf 1 Uhr nachts. Nach einem Neustart und einem Update geht er denselben Weg, falls die Meldung ausblieb.
- **Die App startet einmal neu**, wenn sie in einer anderen Zeitzone aus dem Hintergrund zurückkommt (`src/ui/time-zone.ts`). Der Browser stellt
  sich selbst um.
- **iPhone:** `DATE` zählt dort nur Sekunden herunter (`UNTimeIntervalNotificationTrigger`), `CALENDAR` nennt Tag und Uhrzeit. Expo hängt aber
  seinen eigenen Kalender daran (`TriggerRecords.swift`), und der bleibt bei der Zeitzone von zu Hause: Gemessen auf einem nachgebauten iPhone mit
  iOS 26, nach dem Wechsel nach Shanghai standen alle Termine auf 2 Uhr nachts. Der Swift-Teil des Bausteins (`ios/OnTimeReminderModule.swift`) legt
  darum nach jedem Planen dieselben Termine noch einmal ohne Kalender an. Danach gemessen: Nach dem Wechsel standen alle sieben auf 18 Uhr Ortszeit,
  noch bevor die App wieder offen war.

## Nachtrag 02.01.2027: einschalten und gleich wieder aus
Planen heißt: alles löschen, dann sieben Termine anlegen, jeden Schritt einzeln. Wer dazwischen ausschaltete, dessen Löschen lief mittendrin, und der
Rest kam danach noch dazu. Der Schalter stand auf „Aus“, und es kam trotzdem eine Erinnerung. Jetzt läuft alles nacheinander, und der letzte Wunsch
gilt (`src/ui/reminder.ts`).

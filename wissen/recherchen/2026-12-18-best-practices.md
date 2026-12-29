---
stand: 2026-12-18
sicherheit: gemischt
---

# Best Practices der Großen: was Dúdu noch fehlt

Auftrag Elias (18.12.2026): im Netz nach Best Practices für Performance, Release, Design und Usability suchen, die von
führenden Firmen stammen und bei uns fehlen. Abgeglichen mit dem Code auf `develop` (Stand c5cb178). Issue #97.

Kennzeichnung je Aussage: **Belegt** (Quelle verlinkt oder im Code nachgesehen), **Allgemein**, **Vermutung**, **Offen**.

## Schon gut (kein Handlungsbedarf)

- **Bewegung reduzieren:** Reanimated hält sich standardmäßig an die Systemeinstellung (`ReduceMotion.System`),
  `withTiming` und `withSpring` springen dann direkt ans Ziel. **Belegt:**
  [Reanimated, Accessibility](https://docs.swmansion.com/react-native-reanimated/docs/guides/accessibility). Die
  Definition-of-Done-Zeile ist damit für Reanimated-Animationen erfüllt.
- **Updates blockieren den Start nicht:** `fallbackToCacheTimeout` steht auf dem Standard 0, so wie Expo es empfiehlt.
  **Belegt:** [Expo, App startup time](https://expo.dev/articles/app-performance-and-reliability/app-startup-time),
  `app.json` ohne eigenen Wert.
- **Hauptaktion groß und farbig:** Googles Studien zu Material 3 Expressive (46 Studien, über 18.000 Personen) fanden
  wichtige Knöpfe bis zu viermal schneller, wenn sie größer und farblich abgesetzt sind; Menschen ab 45 waren dann so
  schnell wie Jüngere. **Belegt:**
  [Google Design, Expressive Material Design](https://design.google/library/expressive-material-design-google-research).
  Bei uns: roter 56-dp-Hauptknopf je Bildschirm, geprüft in `e2e/ux.spec.ts`.
- **Regeln für ältere Nutzer:** Eine Übersichtsarbeit über 16 Studien nennt als wichtigste Regeln: vereinfachen,
  größere Bedienelemente mit Abstand, Tippen statt Gesten, Symbole mit Text, klare Rückmeldung nach jedem Tippen,
  sichtbarer Ausweg auf jedem Bildschirm. **Belegt:**
  [JMIR mHealth 2023, Design Guidelines for Older Adults](https://pmc.ncbi.nlm.nih.gov/articles/PMC10557006/). Das
  deckt sich mit `wissen/gestaltung.md` (48 dp, Zurück-Knopf überall, Wischen nur als Abkürzung).

## Gebaut in #97 (unsichtbar, kommt per Update)

1. **Fehlerseite statt weißem Bildschirm.** Expo Router fängt Fehler eines Bildschirms ab, wenn das Layout eine
   `ErrorBoundary` exportiert; `retry` rendert neu. **Belegt:**
   [Expo Router, Error handling](https://docs.expo.dev/router/error-handling). Neu: `src/ui/error-screen.tsx` mit
   „Neu starten“ (zurück zur Startseite; die Navigation baut sich nach einem Fehler im Wurzel-Layout ohnehin neu auf,
   im Web geprüft) und „Fehler weitergeben“ (Teilen-Menü, nur auf Antippen, ohne Stapel und Pfade). Bild:
   `/mnt/project-files/vorschau/fehlerseite-hell-dunkel.jpg` (Projektordner).
2. **Wortreihenfolge beim Bauen statt bei jedem Start.** `WORDS_ABC` sortierte 5.363 Wörter beim Laden des Moduls.
   Gemessen auf dem Cloud-Rechner: 18 bis 26 ms (auch ohne JIT, `node --jitless`). Auf einem fünf Jahre alten Handy
   mit Hermes vermutlich das Fünf- bis Zehnfache (**Vermutung**, nicht auf dem Gerät gemessen). Jetzt
   `assets/data/abc.json` aus `tools/build-order.mjs`, ein Test prüft, dass die Datei zur Wortliste passt. Entspricht
   der eigenen Regel „Daten vorab gebaut statt zur Laufzeit berechnet“ (Technik-Leitlinie).

## Nachtrag: Nr. 1 gebaut

Elias hat am 18.12. per Karte „Ja, mit der nächsten APK“ gewählt. Umsetzung: `src/lib/reminder.ts` (Logik mit Tests),
`src/ui/reminder.ts` (Benachrichtigungen, im Web ausgeblendet), Schalter und Uhrzeit unter „Ich“. Einzelne Termine für
die nächsten 7 Tage statt `DAILY`, damit nach dem Lernen am selben Tag keine kommt und nach einer Woche ohne
App-Start Ruhe ist. Bild: `/mnt/project-files/vorschau/erinnerung-aus-an-dunkel.jpg`.

## Vorschläge, nach Nutzen geordnet

| Nr. | Bereich | Vorschlag | Quelle | Braucht |
|---|---|---|---|---|
| 1 | Usability | **Tägliche Erinnerung** zur selbst gewählten Uhrzeit, aus, bis man sie einschaltet; höchstens eine am Tag | Duolingo: Erinnerungen und Serie waren lange der größte Wachstumshebel, Regel „protect the channel“ (nicht zu viel senden). **Belegt:** [Lenny's Newsletter, Duolingo](https://lennysnewsletter.com/p/how-duolingo-reignited-user-growth). Technik: `expo-notifications`, Auslöser `DAILY`, ohne Push-Server; ohne Genau-Wecker-Recht kommt sie ungefähr pünktlich. **Belegt:** [Expo Notifications v58](https://docs.expo.dev/versions/v58.0.0/sdk/notifications/) | OK von Elias (sichtbar, neue Berechtigung), neue APK |
| 2 | Release | **Entwickler-Verifizierung für APKs** vorbereiten: kostenloses Konto „limited distribution“ für Hobby-Entwickler, ohne Ausweis, bis 20 Geräte. Pflicht seit 30.09.2026 in Brasilien, Indonesien, Singapur, Thailand, 2027 weltweit | **Belegt:** [Android Developers Blog](https://developer.android.com/blog/posts/android-developer-verification-rolling-out-to-all-developers-on-play-console-and-android-developer-console). Am 18.12. waren es 20 Geräte, seit November 2026 sind es 50. Neuer Stand vom 29.12.: [Lessons Learned](../lessons-learned.md) | Elias (Konto anlegen), sobald Deutschland dran ist |
| 3 | Performance | **Schriften beim Bauen einbetten** (Config-Plugin von `expo-font`) statt `useFonts` beim Start; der Startbildschirm wartet dann nicht auf das Laden der 6 Schriftdateien | Expo empfiehlt das Plugin für Android und iOS, „more efficient than useFonts“. **Belegt:** [expo-font v58](https://docs.expo.dev/versions/v58.0.0/sdk/font/). Auf Android wird der Dateiname zum Schriftnamen: unsere Namen (`Figtree-400`) passen schon | neue APK, Prüfung auf dem Gerät; Web behält `useFonts` |
| 4 | Release | **Hinweis „Neue Version bereit“** mit Knopf „Neu starten“ (Hook `useUpdates`), statt dass Updates erst beim übernächsten Start greifen | **Belegt:** [Expo, Production playbook for OTA updates](https://expo.dev/blog/the-production-playbook-for-ota-updates) | Bild vorher (sichtbar), kommt per Update |
| 5 | Release | **Gestaffelt ausrollen und zurückrollen** dokumentieren: `eas update --rollout-percentage`, `eas update:revert-update-rollout`, `eas update:rollback`; vor jedem Update prüfen, dass alte Versionen die gespeicherten Daten noch lesen können | **Belegt:** wie Nr. 4 | Abschnitt in ADR 0001, kein Code |
| 6 | Performance | **R8 und Ressourcen-Schrumpfen** (`enableMinifyInReleaseBuilds`, `enableShrinkResourcesInReleaseBuilds` in `expo-build-properties`) | **Belegt:** [expo-build-properties](https://docs.expo.dev/versions/latest/sdk/build-properties/). Einsparung bei uns **Offen** (ADR 0001: „nur wenige MB“) | neue APK, gründlicher Gerätetest |
| 7 | Usability | **Fortschritt sichern:** Android sichert App-Daten von selbst in Google Drive (bis 25 MB, ab Android 6, bei WLAN). Prüfen, dass der Lernstand beim Handywechsel mitkommt; zusätzlich „Lernstand als Datei sichern/laden“ unter „Ich“ | **Belegt:** [Android, Back up user data](https://developer.android.com/training/backup). Ob `expo-sqlite/kv-store` mitgesichert wird: **Offen** | Gerätetest, Export wäre sichtbar |
| 8 | Release | **Bildschirm-Tests auf echtem Android-Build** (Maestro), nicht nur im Web: Expo führt das als eigenen Job nach dem Build aus | **Belegt:** [EAS Workflows, E2E](https://docs.expo.dev/eas/workflows/examples/e2e-tests/). Kosten bei Expo **Offen**, Kontingent bis 01.01.2027 leer; Alternative Emulator in GitHub Actions | eigene Aufgabe |
| 9 | Design | **Tablets quer:** Ab Ziel-API 36 ignoriert Android 16 die Hochformat-Sperre auf Bildschirmen ab 600 dp, ab API 37 ohne Ausnahme; Play verlangt API 37 ab August 2027 | **Belegt:** [Android Developers Blog, Android 16](https://android-developers.googleblog.com/2025/01/orientation-and-resizability-changes-in-android-16.html). Papas Handy ist schmaler, betrifft also nur Tablets. Mittige Spalte (720 dp) haben wir schon | Bilder im Querformat prüfen |

Nicht übernommen: Absturzberichte über Sentry oder Ähnliches (schickt Daten nach außen, widerspricht „alles bleibt auf
dem Gerät“); die Fehlerseite mit Teilen-Knopf ist der datensparsame Ersatz. **Allgemein.**

## Empfehlung

Vor Weihnachten nur noch, was kein neues APK braucht: Nr. 4 und 5. Nr. 1 und 3 zusammen in die nächste APK, sobald
sie ohnehin gebaut wird (Workflow „Android-APK (auf GitHub gebaut)“). Nr. 2 im Januar 2027 prüfen. **Vermutung**
zur Reihenfolge, Grund: Weihnachten zählt die Stabilität auf Papas Handy mehr als neue Funktionen.

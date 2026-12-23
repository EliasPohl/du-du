---
titel: "App-Guidelines: Architektur, Tests, Fehlervermeidung, Release"
art: anleitung
stand: 2026-12-15
status: pruefen
ursprung: claude
heimat: Wissen
quelle: Brain, Wissen/wiki (Kopie, 16.12.2026)
kurz: "Technische Regeln: Schichten, TypeScript strict, Testpyramide mit E2E und Bildvergleich, Performance-Budget, CI/CD, Absturzberichte."
sicherheit: allgemein
---

# Architektur, Tests, Fehlervermeidung, Release

Teil von [app-guidelines](app-guidelines.md). Abnahme über [app-definition-of-done](app-definition-of-done.md).

## Architektur

- **Schichten:** Bildschirme (nur Darstellung und Verdrahtung) → Bausteine → Logik als reine Funktionen → Speicher-
  und Plattform-Adapter. Logik importiert nie UI oder Plattform. So ist sie ohne Gerät testbar. (Allgemein)
- **Austauschbare Adapter** für alles Äußere (Speicher, Sprachausgabe, Netz, Uhrzeit), damit Tests und spätere
  Wechsel ohne Umbau gehen (Lesson „keine fest eingebauten Daten“, [Wissen im Repo (wissen/INDEX.md)](../INDEX.md)). (Belegt)
- **Offline zuerst**, wenn möglich: Daten auf dem Gerät, Netz nur als Ergänzung. Datenformate versionieren und
  Migrationen testen. (Allgemein)
- **Architekturentscheidungen als ADR**, Wechsel nur mit Begründung. Wenige, gut gepflegte Abhängigkeiten;
  Plattform- oder Expo-Module vor Drittpaketen. (Allgemein)
- Bei Expo/React Native: Doku der genutzten SDK-Version lesen, nicht aus dem Gedächtnis (Expo ändert jede Version
  APIs). Native Ordner nie von Hand ändern, nur über `app.json` und Config-Plugins. (Belegt: docs.expo.dev)

## Fehlervermeidung

| Ebene | Maßnahme |
|---|---|
| Editor | TypeScript `strict`, dazu `noUncheckedIndexedAccess`; kein `any`, kein `@ts-ignore` ohne Kommentar mit Grund |
| Lint | ESLint mit React-Hooks-Regeln (`npx expo lint`), Prettier; Warnungen gelten als Fehler |
| Commit | Pre-Push-Hook führt Typen, Lint, Tests aus; nie `--no-verify` |
| Review | jeder PR mit Übergabebericht; ein zweiter Blick (Mensch oder eigener Review-Agent) auf Logik und Grenzfälle |
| Laufzeit | Error Boundary um jeden Bildschirm mit freundlicher Meldung und Neustart-Knopf; Eingaben an Grenzen prüfen |
| Release | Absturzberichte (z. B. Sentry, Bugsnag oder Android vitals), nur wenn mit den Datenschutzregeln vereinbar |

(Allgemein; React-Hooks-Lint und `expo lint` **belegt**: expo.dev/blog/best-practices-for-reducing-lag-in-expo-apps)

## Testen (Testpyramide)

1. **Unit-Tests (viele, schnell):** jede Logikfunktion, Grenzfälle, Fehlerfälle, Datumsgrenzen, leere Eingaben.
   Vitest oder Jest. (Allgemein)
2. **Komponententests (einige):** Bausteine und Bildschirme mit React Native Testing Library, wie ein Nutzer sie
   bedient (Text finden, drücken), nicht über interne Zustände. (Allgemein)
3. **E2E (wenige, wichtigste Abläufe):** auf echtem Build im Emulator. Für Expo empfiehlt die Doku **Maestro**, in
   EAS Workflows als eigener Job nach dem Build. **Belegt:** docs.expo.dev/eas/workflows/examples/e2e-tests. Für
   den Web-Export zusätzlich Playwright. (Allgemein)
4. **Bildvergleich (visuelle Regression):** Bildschirmfotos der Hauptbildschirme je Pull Request, Abweichungen
   ansehen und bewusst freigeben. (Allgemein)
5. **Regression:** Jeder gefundene Fehler bekommt zuerst einen roten Test, dann die Korrektur. (Allgemein)
6. **Manuell auf dem Gerät** vor jedem Release: Release-Build, kleines und großes Handy, offline, nach Update von
   der Vorversion. (Allgemein)

Tests sind schnell (Unit-Suite unter einer Minute), unabhängig voneinander und ohne Zufall; wackelnde Tests werden
sofort repariert, nie abgeschaltet. (Allgemein)

## Performance-Budget

- **60 Bilder je Sekunde = 16,67 ms je Bild.** Performance nur im Release-Build messen; `console.log` bremst den
  JS-Thread und wird im Release entfernt; lange Listen mit `getItemLayout` oder FlashList/Legend List; schwere
  Arbeit nach Animationen. **Belegt:** reactnative.dev/docs/performance
- React Compiler statt Handarbeit mit `useMemo`/`useCallback`; Profiler nutzen, um unnötiges Neuzeichnen zu finden.
  **Belegt:** expo.dev/blog/best-practices-for-reducing-lag-in-expo-apps
- Ziele vorher festlegen: Kaltstart (Vermutung als Richtwert: unter 2 s auf einem Mittelklasse-Handy), keine
  sichtbaren Ruckler, App-Größe. Messen mit Android-Studio-Profiler bzw. Perfetto. (Allgemein)
- **Schwache und ältere Handys sind der Maßstab (Elias, 16.12.2026):** Die App soll später jeder laden können und
  auf jedem üblichen Android-Handy flüssig laufen, ohne es auszulasten. Zielgerät: einfaches Handy mit 2 GB RAM,
  etwa fünf Jahre alt, 64-Bit-ARM (32-Bit seit 23.12.2026 nicht mehr, ADR 0001). Daraus folgt: keine Rechenmodelle auf dem Gerät (Stimme vorab
  aufgenommen, Spracherkennung vom System), Listen virtualisiert, Daten vorab gebaut statt zur Laufzeit berechnet,
  Animationen nur über Reanimated auf dem UI-Thread. (Vermutung, bis auf echtem Gerät gemessen)
- **Budgets, automatisch geprüft:** APK-Download höchstens 100 MB (Workflow „APK-Größe messen“; am 16.12.2026 von 60 auf 70 MB angehoben, damit jedes Wort der HSK-Liste eine Aufnahme hat, am 17.12.2026 auf 80 MB für 30 Texte je Stufe, am 18.12.2026 auf 110 MB für vorab gedehnte langsame Aufnahmen, am 19.12.2026 nach kleinerer Kodierung zurück auf 100 MB, ADR 0005), JS-Bundle (Hermes-Bytecode) höchstens
  8 MB (17.12.2026 von 7 auf 8 MB angehoben, Stand 7,3 MB mit 180 Texten und Schreib-Übung; Bytecode wird nicht geparst, seit 23.12.2026 beim Start entpackt, ADR 0001), Startseite und Wortliste mit sechsfach gedrosselter CPU in höchstens 3 s bedienbar (Playwright-Test
  `e2e/leistung.spec.ts`). Ein Budget wird nur mit Begründung im PR angehoben. (Allgemein)
- **Qualitätsgrenzen von Google Play (Android vitals):** Absturzrate höchstens 1,09 %, ANR-Rate (App reagiert
  nicht) höchstens 0,47 % der täglichen Nutzer, je Gerätemodell 8 %. Darüber sinkt die Sichtbarkeit im Store.
  **Belegt:** developer.android.com/google/play/vitals. Eigenes Ziel: deutlich darunter, praktisch null.

## CI/CD und Release

- **CI bei jedem PR:** Typen, Lint, Unit-Tests, Build, E2E, Prüfskripte. Rot blockiert den Merge. (Allgemein)
- **Branches:** `develop` für laufende Arbeit, `main` nur Freigegebenes, kleine PRs, Squash-Merge
  ([Arbeitsablauf (AGENTS.md)](../../AGENTS.md)). (Belegt)
- **Builds in der Cloud** (EAS Build), Profile für Entwicklung, Vorschau und Produktion; Signierschlüssel nie im
  Repo. **Updates** über EAS Update nur für JS-Änderungen, native Änderungen brauchen einen neuen Build. (Allgemein,
  docs.expo.dev/eas)
- **Gestaffelt ausrollen:** erst eigenes Gerät, dann wenige Testnutzer, dann alle. Jede Version mit Changelog und
  Möglichkeit, auf die Vorversion zurückzugehen. (Allgemein)
- **Versionen** vergibt der Mensch; Version und Changelog passen zusammen (Test). (Belegt: [Wissen im Repo (wissen/INDEX.md)](../INDEX.md))

Themen: #app-entwicklung #architektur #testen #performance #ci-cd #expo

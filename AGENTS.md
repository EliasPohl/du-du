# Dúdu: Regeln und Landkarte für KI-Agenten

Chinesisch-Lern-App (Expo SDK 58, Expo Router, TypeScript) für einen deutschsprachigen Erwachsenen, der Chinesisch
lernt: HSK-Stufe wählen, passenden Text lesen, vorlesen lassen, nachsprechen, Wörter wiederholen. Android zuerst,
offline, ohne Login, Open Source (MIT). Ziel: fertig auf dem Handy bis 24.12.2026.

## Start (vor der ersten Handlung)

1. **Pflichtlektüre, vollständig** (nicht überfliegen, nicht aus dem Gedächtnis ergänzen):
   1. [wissen/stand.md](wissen/stand.md): Stand und nächste Schritte
   2. [wissen/entscheidungen.md](wissen/entscheidungen.md): was entschieden ist
   3. [wissen/lessons-learned.md](wissen/lessons-learned.md): was schon schiefging
   4. [wissen/INDEX.md](wissen/INDEX.md): was sonst wo steht
   5. [wissen/guidelines/app-guidelines.md](wissen/guidelines/app-guidelines.md) und
      [app-definition-of-done.md](wissen/guidelines/app-definition-of-done.md): allgemeine App-Leitlinien und
      Definition of Done (gilt für jedes Feature)
   6. diese Datei bis zum Ende

   | Die Aufgabe betrifft | Zusätzlich lesen |
   |---|---|
   | jede Aufgabe | das Issue samt Kommentaren |
   | Code in `src/` | passende ADRs in [docs/adr/](docs/adr/), Abschnitt „Expo“ unten, [Technik-Leitlinie](wissen/guidelines/app-guidelines-technik.md) |
   | Oberfläche | [wissen/gestaltung.md](wissen/gestaltung.md) (Pflicht), [UX/UI](wissen/guidelines/app-guidelines-ux-ui.md), [Design](wissen/guidelines/app-guidelines-design.md), [Referenz-Apps](wissen/guidelines/app-design-referenzen.md), [ADR 0004](docs/adr/0004-gestaltung.md), `src/ui/kit.tsx` |
   | Lerninhalte, Texte, Vokabeln | [ADR 0002](docs/adr/0002-inhalte-vorab-gebaut.md), `tools/` |
   | Lernlogik (FSRS, Bewertung) | [ADR 0003](docs/adr/0003-lernlogik.md), `src/lib/` mit Tests |
   | Tests, Build, Verteilung, Release | [ADR 0001](docs/adr/0001-expo-und-apk.md), `eas.json`, `tools/release.mjs`, [Technik-Leitlinie](wissen/guidelines/app-guidelines-technik.md) |
   | Daten, Berechtigungen, Pakete | [Sicherheit](wissen/guidelines/app-guidelines-sicherheit.md) |

2. **Umgebung prüfen:** `git fetch --prune`, `git status -sb` (richtiger Branch, aktueller Stand), `gh auth status`,
   `node -v` (22), `npm ci` gelaufen. Jeder Fehler geht mit fertiger Anleitung an Elias.
3. **Einlese-Nachweis** in der ersten Antwort und im Issue-Kommentar: gelesene Dateien (Pfade); Ziel, Stand und Weg
   einer Aufgabe bis zum Merge in eigenen Worten; zwei passende Lessons Learned und eine Entscheidung; eine passende Regel aus den Guidelines und wie sie eingehalten
   wird; was offen ist. Wo Repo-Regeln (`wissen/`, ADRs) strenger oder genauer sind als die Guidelines, gelten sie.
4. **Nichts erfinden:** jede fachliche Aussage mit Quelle (Datei, ADR, Test, offizielle Doku mit Link) und
   gekennzeichnet als **Belegt**, **Allgemein**, **Vermutung** oder **Offen**. Erst im Repo suchen, dann fragen.
5. **Wann fragen:** nur bei sichtbarer Änderung der Oberfläche (vorher Bild zeigen), Architekturänderung, Aufgaben, die
   einen Menschen brauchen, Release nach `main`, Kosten, Rechten oder Zugangsdaten, Widerspruch zwischen Dateien, Tests,
   die nach zwei ernsthaften Versuchen rot bleiben. Sonst selbstständig zu Ende bringen und die nächste freie Aufgabe nehmen.

## Ordner

| Ordner | Inhalt |
|---|---|
| `src/app/` | Bildschirme (Expo Router). `(tabs)/`: Lesen, Wörter, Stand. `lesson/[id]`, `speak/[id]`, `review`, `onboarding` |
| `src/lib/` | reine Logik, Tests in `src/lib/__tests__` (vitest): Textauswahl, FSRS, Aussprachebewertung, Lernserie, Speicher |
| `src/ui/` | Farben (`theme.ts`) und Bausteine (`kit.tsx`). Farben nur aus `useTheme().c` |
| `modules/`, `plugins/` | zwei kleine eigene Bausteine in Kotlin: pünktliche Erinnerung (ADR 0010) und Start auf einem vollen Handy (ADR 0011). Brauchen eine neue APK |
| `assets/` | Icons, Schrift, gebaute Daten (`assets/data/`, nie von Hand ändern) |
| `tools/` | Inhalts-Pipeline, Icons, Release-Skript, Prüfskripte (nur `develop`) |
| `e2e/` | Bildschirm-Tests mit Playwright gegen den Web-Export (nur `develop`) |
| `wissen/`, `docs/adr/` | Projektwissen und Architekturentscheidungen (nur `develop`) |

## Grundregeln

- Deutsch in Oberfläche, Kommentaren, Commits, PRs und Wissen. Elias ist Git-Einsteiger: Anleitungen als nummerierte
  Schritte, je Schritt ein Codeblock mit fertigen Befehlen, erwartetes Ergebnis dazu.
- Privates Projekt: keine Firmendaten, keine Namen Dritter, keine Zugangsdaten im Repo.
- App: keine Daten nach außen, kein Tracking, kein Login. Alles bleibt auf dem Gerät.

## Arbeitsablauf je Aufgabe (sieben Schritte)

1. **Aufgabe nehmen:** Issue (Vorlage „Aufgabe“), Branch `feature/<issue-nr>` (oder `fix/<issue-nr>`) von `develop`
   anlegen und sofort pushen. Der Branch ist die Sperre. Board-Status „In Arbeit“.
2. **Einlesen** (Abschnitt Start) und Einlese-Nachweis als Issue-Kommentar.
3. **Plan** als Issue-Kommentar (Vorlage in [wissen/INDEX.md](wissen/INDEX.md)). Braucht er ein OK (siehe „Wann
   fragen“), erst fragen.
4. **Bauen** in kleinen Schritten, ein Commit je Schritt, **nach jedem Commit pushen**. Ohne Push seit drei Stunden
   gilt die Sperre als verwaist.
5. **Prüfen:** `npm run check`; bei sichtbaren Änderungen zusätzlich `npm run build:web && npm run e2e` und ein Bild.
6. **Wissen nachtragen** (siehe unten) und CHANGELOG, im selben Commit wie die Änderung.
7. **PR nach `develop`** mit Übergabebericht (PR-Vorlage), Board „In Review“. Vor dem Merge
   `git pull --rebase origin develop`, CI grün. Merge per Squash, Branch löschen, Issue schließen, Board „Erledigt“.

## Changelog (Pflicht)

Jede Änderung: eine Zeile in [CHANGELOG.md](CHANGELOG.md) unter „Unveröffentlicht“, in der passenden Gruppe
(**Neu**, **Geändert**, **Behoben**, **Entfernt** für Anwender sichtbar; **Intern** für Werkzeuge, Doku, Tests).
Format: `- **Kurzer Titel:** ein bis zwei Sätze ohne Fachjargon. (ADR 00xx)`. Keine Versionsnummer vergeben.

## Wissen pflegen (Pflicht)

| Was | Wohin |
|---|---|
| Stand und nächste Schritte | `wissen/stand.md` überschreiben |
| Entscheidung | neue Zeile oben in `wissen/entscheidungen.md` |
| Architekturentscheidung | zusätzlich ADR `docs/adr/NNNN-titel.md` (Vorlage `docs/adr/0000-vorlage.md`) |
| War unklar, ist jetzt klar | neuer Eintrag oben in `wissen/lessons-learned.md` |
| Recherche | `wissen/recherchen/JJJJ-MM-TT-thema.md`, im INDEX verlinken |

Fakten nur an einer Stelle, sonst verlinken. Dateien unter 200 Zeilen. Kopf mit `stand:` und `sicherheit:`.
`npm run wissen` prüft Köpfe und Links (läuft in `npm run check`).

## Git und Pull Requests

- `main` gehört Elias: nur das fertige Produkt, das auf dem Handy läuft. Nie direkt auf `main` pushen, kein Force-Push.
- `develop` sammelt die Agenten-Arbeit. Agenten dürfen saubere PRs nach `develop` selbst mergen (Squash).
- **Release nach `main`** nur als Release-Commit aus der Positivliste: `node tools/release.mjs <Version>` legt
  `release/<Version>` mit nur den Produktdateien an und prüft den Stand. Elias vergibt die Version und führt den PR
  nach `main` zusammen. Tests, Werkzeuge und Wissen bleiben auf `develop`.
- Mehrere Agenten gleichzeitig: jeder in einem eigenen `git worktree`, nie zwei im selben Ordner.
- Nie auf einem gemergten Branch weiterarbeiten. Aufräumen: `git fetch --prune`, `git branch -d <name>`.
- Vor jedem Push läuft `npm run check` (`.githooks/pre-push`, aktiviert durch `npm install`). Nie `--no-verify`,
  nie Tests abschalten, um grün zu werden.

## Inhalte

- Neue Lesetexte in `tools/texts-src/` anlegen, dann `npm run content`. Jeder Text braucht mindestens 90 % bekannte
  Wörter der Stufe (sonst FAIL). `assets/data/*.json` nie von Hand ändern.
- Zeichen mit mehreren Lesarten: im Text erzwingen (`一 只|zhī 猫`) und die Bedeutung dazu in `tools/lesarten.txt` eintragen.
  Fehlt sie, bricht der Bau ab.
- Pakete: `npx expo install` braucht api.expo.dev. Ist es gesperrt (Cloud-Umgebung), `npm install paket@~58`.
  Expo-Befehle dort mit `EXPO_OFFLINE=1 CI=1`.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

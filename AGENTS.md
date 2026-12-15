# Dúdu – Hinweise für Agenten

Chinesisch-Lern-App (Expo SDK 58, Expo Router, TypeScript). Zielgruppe: ein deutschsprachiger Erwachsener,
der Chinesisch lernt. Oberfläche komplett auf Deutsch, große Schrift, wenig Entscheidungen pro Bildschirm.

## Aufbau

- `src/app/` – Bildschirme (Expo Router). `(tabs)/`: Lesen, Wörter, Stand. `lesson/[id]`, `speak/[id]`, `review`, `onboarding`.
- `src/lib/` – reine Logik mit Tests in `src/lib/__tests__` (vitest): Textauswahl, FSRS, Aussprachebewertung, Lernserie, Speicher.
- `src/ui/` – Farben (`theme.ts`) und Bausteine (`kit.tsx`). Farben nur aus `useTheme().c`.
- `tools/` – Inhalts-Pipeline (Node-Skripte), Ergebnis in `assets/data/`.

## Regeln

- Vor dem Fertigmelden: `npm test` und `npm run typecheck`.
- `npx expo install` braucht api.expo.dev; ist es gesperrt, Pakete mit `npm install paket@~58` installieren.
- Neue Lesetexte: in `tools/texts-src/` anlegen, `npm run content` muss ohne FAIL durchlaufen.
- Keine Daten nach außen senden, kein Tracking, kein Login.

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

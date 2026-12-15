@AGENTS.md

# Arbeitsweise für Claude in diesem Repo

- Sprache: Deutsch in Oberfläche, Kommentaren, Commits und PRs. Elias ist Git-Einsteiger: Schritte nummeriert und mit kopierbaren Befehlen erklären.
- Branches: `main` = was auf Papas Handy läuft, `develop` = Integration. Arbeit immer auf `feature/<kurz>` oder `fix/<kurz>` von `develop`. PRs nach `develop` per Squash. Claude darf saubere PRs nach `develop` selbst mergen. `develop` → `main` nur mit ausdrücklichem Ja von Elias für genau diesen PR.
- Versionen (SemVer 0.MINOR.PATCH in app.json) vergibt nur Elias. Jede Änderung trägt sich im selben Commit in CHANGELOG.md unter „Unveröffentlicht“ ein.
- Vor jedem Push läuft `npm run check` (Hook in `.githooks/pre-push`, wird von `npm install` aktiviert). Nie mit `--no-verify` umgehen, nie Tests abschalten, um grün zu werden.
- Sichtbare Änderungen: `npm run build:web && npm run e2e`, und Elias vorher ein Bild zeigen.
- Pakete: `npx expo install` geht in der Cloud-Umgebung nicht (api.expo.dev gesperrt). Stattdessen `npm install paket@~58`. Expo-Befehle mit `EXPO_OFFLINE=1 CI=1`.
- Inhalte: Texte in `tools/texts-src/*.json` bearbeiten, dann `npm run content`. Nie `assets/data/texts.json` von Hand ändern.
- Sicherheit: keine Schlüssel, Tokens oder Passwörter im Repo; kein Tracking, kein Login; alle Daten bleiben auf dem Gerät. Keine Firmendaten (privates Projekt).
- Aussagen in Berichten kennzeichnen: belegt (geprüft), allgemein, Vermutung, offen.

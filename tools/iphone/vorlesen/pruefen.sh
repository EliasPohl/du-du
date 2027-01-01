#!/bin/bash
# pruefen.sh <Gerät> <App-Kennung> <Schema> <Ordner>: prüft im laufenden Simulator, was VoiceOver vorfindet. Ruft probe.sh auf (Weg „vorlesen“).
set -uo pipefail
hier=$(cd "$(dirname "$0")" && pwd); bau=$(mktemp -d)
command -v xcodegen > /dev/null || HOMEBREW_NO_AUTO_UPDATE=1 HOMEBREW_NO_INSTALL_CLEANUP=1 brew install --quiet xcodegen || exit 1
# Alles in einen Ordner: Xcode sucht die Swift-Datei neben dem erzeugten Projekt.
cp "$hier/projekt.yml" "$hier/Vorlesen.swift" "$bau" && xcodegen generate --quiet --spec "$bau/projekt.yml" || exit 1
# Was mit TEST_RUNNER_ anfängt, reicht Xcode ohne diesen Anfang an die Prüfung weiter.
TEST_RUNNER_KENNUNG=$2 TEST_RUNNER_SCHEMA=$3 TEST_RUNNER_ERGEBNIS=$4/vorlesen.txt TEST_RUNNER_BILDER=$4/bilder TEST_RUNNER_SEITEN=$hier/seiten.txt \
  xcodebuild test -project "$bau/Vorlesen.xcodeproj" -scheme Vorlesen -destination "id=$1" -derivedDataPath "$bau/dd" > "$4/vorlesen-xcode.txt" 2>&1
ergebnis=$?
grep -E '^(ABBRUCH|TIPP .*fehlt|FUND)' "$4/vorlesen.txt" 2> /dev/null || tail -60 "$4/vorlesen-xcode.txt"
exit $ergebnis

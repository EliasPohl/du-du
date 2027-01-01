#!/bin/bash
# probe.sh <Dúdu.app> <Gerätetyp> <Ordner> [Wege] : startet die App im iPhone-Simulator und klickt sie mit Maestro durch.
# Wege: ein Ordner hier (klickweg, dauerlauf) oder einzelne Dateien daraus, mit Leerzeichen getrennt. „vorlesen“ prüft statt dessen, was VoiceOver
# vorfindet (vorlesen/pruefen.sh).
# Läuft nur auf einem Mac (GitHub Actions, iphone-probe.yml). Gerätetyp wie bei Apple, zum Beispiel „iPhone 17“.
set -uo pipefail
app=$1; typ=$2; ziel=$3; wege=${4:-klickweg}
hier=$(cd "$(dirname "$0")" && pwd)
read -ra pfade <<< "$wege"; pfade=("${pfade[@]/#/$hier/}")
mkdir -p "$ziel/bilder" && ziel=$(cd "$ziel" && pwd)
kennung=$(plutil -extract CFBundleIdentifier raw "$app/Info.plist")
programm=$(plutil -extract CFBundleExecutable raw "$app/Info.plist")
schema=$(plutil -extract CFBundleURLTypes.0.CFBundleURLSchemes.0 raw "$app/Info.plist")

# Ein frisches Gerät mit dem neuesten iOS, das dieser Mac kennt.
read -r typ_id laufzeit < <(xcrun simctl list -j | python3 -c '
import json, sys
d = json.load(sys.stdin)
typ = next((t["identifier"] for t in d["devicetypes"] if t["name"] == sys.argv[1]), "")
ios = [r for r in d["runtimes"] if r["isAvailable"] and r["identifier"].startswith("com.apple.CoreSimulator.SimRuntime.iOS")]
neu = max(ios, key=lambda r: [int(x) for x in r["version"].split(".")])["identifier"] if ios else ""
print(typ, neu)' "$typ")
[ -n "$typ_id" ] && [ -n "${laufzeit:-}" ] || { echo "::error::Gerät „$typ“ oder iOS fehlt auf diesem Mac."; exit 1; }
id=$(xcrun simctl create "Probe" "$typ_id" "$laufzeit")
echo "Gerät: $typ, $laufzeit, $id"

# Auf Deutsch stellen. Das gilt erst nach einem Neustart des Geräts.
xcrun simctl boot "$id" && xcrun simctl bootstatus "$id" -b > /dev/null
xcrun simctl spawn "$id" defaults write -g AppleLanguages -array de-DE
xcrun simctl spawn "$id" defaults write -g AppleLocale -string de_DE
xcrun simctl shutdown "$id"
# Verweise (dudu://…) gleich erlauben, sonst fragt das iPhone „In „Dúdu“ öffnen?“ und verdeckt damit die App. So macht es auch Expo selbst.
python3 -c '
import plistlib, sys
with open(sys.argv[1], "wb") as f:
    plistlib.dump({"com.apple.CoreSimulator.CoreSimulatorBridge-->" + sys.argv[2]: sys.argv[3]}, f, fmt=plistlib.FMT_BINARY)' \
  ~/Library/Developer/CoreSimulator/Devices/"$id"/data/Library/Preferences/com.apple.launchservices.schemeapproval.plist "$schema" "$kennung"
xcrun simctl boot "$id" && xcrun simctl bootstatus "$id" -b > /dev/null

xcrun simctl install "$id" "$app" || exit 1
xcrun simctl spawn "$id" log stream --style compact --predicate "process == \"$programm\" AND NOT (subsystem BEGINSWITH \"com.apple.dt\")" > "$ziel/app.log" 2>&1 &
mitschrift=$!
xcrun simctl launch "$id" "$kennung"
sleep 20
xcrun simctl io "$id" screenshot "$ziel/bilder/00-erster-start.png"
# Der erste Verweis braucht auf einem frischen Gerät manchmal so lange, dass simctl aufgibt. Darum einmal vorab, sonst scheitert ein Weg daran.
xcrun simctl openurl "$id" "$schema://me" || { sleep 10; xcrun simctl openurl "$id" "$schema://me"; }

durchklicken() {
  export MAESTRO_CLI_NO_ANALYTICS=true MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED=true MAESTRO_DISABLE_UPDATE_CHECK=true
  export MAESTRO_DRIVER_STARTUP_TIMEOUT=600000
  [[ $typ == iPad* ]] && tablet=ja || tablet=nein
  # Maestro stürzt beim Start manchmal ab und beendet sich dann nicht, der Mac liefe umsonst bis zum Zeitlimit. Darum zusehen und einmal neu anfangen.
  for versuch in 1 2; do
    maestro --device "$id" --no-ansi test -e TABLET="$tablet" --format junit --output "$ziel/bericht.xml" --test-output-dir "$ziel/maestro" \
      "${pfade[@]}" > "$ziel/maestro.txt" 2>&1 &
    klicker=$!
    while kill -0 "$klicker" 2> /dev/null && ! grep -q '^Exception in thread' "$ziel/maestro.txt"; do sleep "${PAUSE:-5}"; done
    kill -9 "$klicker" 2> /dev/null
    wait "$klicker" 2> /dev/null; ergebnis=$?
    cat "$ziel/maestro.txt"
    grep -q '^Exception in thread' "$ziel/maestro.txt" || break
    echo "::warning::Maestro ist abgestürzt (Versuch $versuch von 2)."
    xcrun simctl terminate "$id" dev.mobile.maestro-driver-iosUITests.xctrunner 2> /dev/null
  done
  # Wie sich die Startseite für VoiceOver liest.
  xcrun simctl terminate "$id" "$kennung"; xcrun simctl launch "$id" "$kennung" > /dev/null; sleep 10
  maestro --device "$id" --no-ansi hierarchy > "$ziel/hierarchie.json" 2> /dev/null
}
if [ "$wege" = vorlesen ]; then
  "$hier/vorlesen/pruefen.sh" "$id" "$kennung" "$schema" "$ziel"; ergebnis=$?
else
  durchklicken
fi

# VORÜBERGEHEND (Issue #185): Bleibt die Erinnerung auf dem iPhone in einer neuen Zeitzone bei ihrer Uhrzeit?
geplant() {
  echo "===== $1, $(date '+%d.%m. %H:%M %Z')"
  find ~/Library/Developer/CoreSimulator/Devices/"$id"/data/Library/UserNotifications -type f | while read -r f; do echo "-- $f"; plutil -p "$f" 2> /dev/null | head -150; done
  xcrun simctl spawn "$id" log show --last 4m --style compact --predicate "(process == \"SpringBoard\" OR process == \"usernotificationsd\") AND eventMessage CONTAINS \"$kennung\"" \
    | grep -i -E 'trigger|schedul|fire|date|zone' | tail -60
}
if [ "$wege" != vorlesen ]; then
  {
    geplant 'vor dem Flug'
    xcrun simctl shutdown "$id"; sudo systemsetup -settimezone Asia/Shanghai; xcrun simctl boot "$id" && xcrun simctl bootstatus "$id" -b > /dev/null; sleep 30
    geplant 'nach der Landung, App noch nicht geöffnet'
    xcrun simctl launch "$id" "$kennung"; sleep 20
    geplant 'App geöffnet'
  } > "$ziel/zeitzone.txt" 2>&1
fi

xcrun simctl io "$id" screenshot "$ziel/bilder/99-ende.png"
kill "$mitschrift" 2> /dev/null
cp ~/Library/Logs/DiagnosticReports/"$programm"*.ips "$ziel/" 2> /dev/null && echo "::error::Die App ist abgestürzt, der Bericht liegt beim Ergebnis."

# Scheitert ein Weg mit „Unknown error“, steht der Grund nur im ausführlichen Protokoll.
[ "$ergebnis" -eq 0 ] || [ "$wege" = vorlesen ] || find "$ziel/maestro" -name maestro.log -exec cat {} + > "$ziel/maestro-ausfuehrlich.log" 2> /dev/null

# Alle Bilder an eine Stelle.
find "$ziel/maestro" -name '*.png' -exec cp {} "$ziel/bilder/" \; 2> /dev/null
# Kann man Uhr und Akku auf jedem Bild lesen? (Issue #157)
if ! python3 "$hier/uhr.py" "$ziel/bilder" | tee "$ziel/uhr.txt"; then
  echo '::error::Uhr und Akku oben sind auf manchen Bildern nicht zu lesen, die Liste steht in uhr.txt.'
  [ "$ergebnis" -ne 0 ] || ergebnis=1
fi
# Klein genug zum Ansehen.
for b in "$ziel"/bilder/*.png; do
  sips -Z 1400 -s format jpeg -s formatOptions 75 "$b" --out "${b%.png}.jpg" > /dev/null && rm "$b"
done
exit "$ergebnis"

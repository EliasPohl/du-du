#!/bin/bash
# safari.sh <iOS-Fassung> <Ordner> [Adresse]: öffnet die Web-Version im Safari eines nachgebauten iPhones mit dieser Fassung und lässt vorlesen
# (klickweg/11-safari.yaml). Mit Maestro, denn dessen Tipps sind echte Berührungen. Läuft nur auf einem Mac (GitHub Actions, iphone-probe.yml).
set -uo pipefail
fassung=$1; ziel=$2; seite=${3:-}
hier=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$ziel" && ziel=$(cd "$ziel" && pwd)
read -r id name < <(xcrun simctl list -j | python3 -c '
import json, sys
d = json.load(sys.stdin)
for r in d["runtimes"]:
    if r["isAvailable"] and r["name"] == "iOS " + sys.argv[1]:
        for g in d["devices"].get(r["identifier"], []):
            if g["name"].startswith("iPhone"):
                print(g["udid"], g["name"]); sys.exit()' "$fassung")
[ -n "${id:-}" ] || { echo "::error::Ein iPhone mit iOS $fassung fehlt auf diesem Mac."; xcrun simctl list runtimes; exit 1; }
echo "iOS $fassung auf $name, ${seite:-Seite im Internet}"
xcrun simctl boot "$id" 2> /dev/null; xcrun simctl bootstatus "$id" -b > /dev/null
# Auf einem frischen Gerät braucht der erste Verweis oft so lange, dass simctl aufgibt. Maestro bräche dann ab, darum hier warten, bis einer ankommt.
for versuch in 1 2 3 4 5 6 7 8; do xcrun simctl openurl "$id" 'https://www.apple.com/de/' && break; echo "Versuch $versuch: Gerät noch nicht bereit"; sleep 30; done
sleep 15
export MAESTRO_CLI_NO_ANALYTICS=true MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED=true MAESTRO_DISABLE_UPDATE_CHECK=true MAESTRO_DRIVER_STARTUP_TIMEOUT=600000
maestro --device "$id" --no-ansi test ${seite:+-e SEITE="$seite"} --test-output-dir "$ziel/maestro" "$hier/klickweg/11-safari.yaml" 2>&1 | tee "$ziel/maestro.txt"
ergebnis=${PIPESTATUS[0]}
xcrun simctl io "$id" screenshot "$ziel/99-zuletzt.png" > /dev/null 2>&1
find "$ziel/maestro" -name '*.png' -exec cp {} "$ziel/" \; 2> /dev/null
for b in "$ziel"/*.png; do sips -Z 1000 -s format jpeg -s formatOptions 75 "$b" --out "${b%.png}.jpg" > /dev/null && rm "$b"; done
xcrun simctl shutdown "$id"
exit "$ergebnis"

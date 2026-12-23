#!/usr/bin/env bash
# Startet in GitHub Actions einen Android-Emulator und wartet, bis er bereit ist.
# Das Google-Abbild ab Android 11 führt ARM-Programme aus, darum lässt sich unsere ARM-APK dort testen.
set -euo pipefail
abbild="system-images;android-${1:-34};google_apis;x86_64"
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm.rules
sudo udevadm control --reload-rules && sudo udevadm trigger --name-match=kvm
werkzeuge="$ANDROID_HOME/cmdline-tools/latest/bin"
yes | "$werkzeuge/sdkmanager" --install emulator platform-tools "$abbild" > /dev/null || true
echo no | "$werkzeuge/avdmanager" create avd --force -n test -k "$abbild" -d pixel_6
echo "$ANDROID_HOME/platform-tools" >> "$GITHUB_PATH"
export PATH="$ANDROID_HOME/platform-tools:$PATH"
nohup "$ANDROID_HOME/emulator/emulator" -avd test -no-window -no-audio -no-boot-anim -no-snapshot \
  -gpu swiftshader_indirect -memory 4096 -cores 4 -partition-size 6000 > "$RUNNER_TEMP/emulator.log" 2>&1 &
timeout 300 adb wait-for-device
timeout 300 bash -c 'until [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d "\r")" = 1 ]; do sleep 2; done'
adb shell input keyevent 82
adb shell getprop ro.product.cpu.abilist

#!/usr/bin/env bash
# Installs the app, maps the runner's local ports onto the phone and saves the first screen.
set -euo pipefail
declare -A PKG=([staff]=com.ayatalbayan.admin [family]=com.ayatalbayan.family)
pkg="${PKG[$APP]}"
mkdir -p "$SHOTS"
for port in 3100 54321 5180 5181 7880 7881; do adb reverse "tcp:$port" "tcp:$port"; done
adb install -r -g "$APK_DIR/$APP.apk"
# Room for the whole run: no-reports.sh reads every line the app logged.
adb logcat -G 64M
adb logcat -c
adb shell monkey -p "$pkg" -c android.intent.category.LAUNCHER 1
sleep 25
adb exec-out screencap -p > "$SHOTS/00-first-screen.png"
adb shell dumpsys window windows | grep -E 'mCurrentFocus|FLAG_SECURE|Window #' > "$SHOTS/windows.txt" || true
adb shell pidof "$pkg" || { echo "::error::$pkg is not running"; exit 1; }

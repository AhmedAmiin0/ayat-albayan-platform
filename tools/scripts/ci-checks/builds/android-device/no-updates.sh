#!/usr/bin/env bash
# What the built APK's manifest says about over-the-air updates. The loader runs as in the store
# build, so a pressed link meets the same start, but it may reach no channel: a closed port on the
# phone itself, and no check on launch. Anything else fails the workflow.
#   no-updates.sh <app.apk>
set -uo pipefail
nowhere='http://127.0.0.1:9/'
fail() { echo "::error::$1"; exit 1; }

aapt2="${AAPT2:-$(find "${ANDROID_HOME:-/nowhere}/build-tools" -name aapt2 2>/dev/null | sort -V | tail -1)}"
tree=$("$aapt2" dump xmltree --file AndroidManifest.xml "$1") || fail 'the manifest cannot be read'

# The value line follows its name line inside one <meta-data>.
value() {
  grep -A1 -F "\"expo.modules.updates.$1\"" <<< "$tree" | sed -nE 's/.*:value\([^)]*\)=//p' \
    | sed -E 's/^"([^"]*)".*/\1/'
}
for name in ENABLED EXPO_UPDATES_CHECK_ON_LAUNCH EXPO_UPDATE_URL EXPO_UPDATES_LAUNCH_WAIT_MS; do
  echo "UPDATES $(basename "$1") $name=$(value "$name")"
done
[ "$(value ENABLED)" = true ] || fail 'the update loader is off, unlike the store build'
[ "$(value EXPO_UPDATES_CHECK_ON_LAUNCH)" = NEVER ] || fail 'the test app checks for updates'
[ "$(value EXPO_UPDATE_URL)" = "$nowhere" ] || fail 'the test app could reach an update channel'

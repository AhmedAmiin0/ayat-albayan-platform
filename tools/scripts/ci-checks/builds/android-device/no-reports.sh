#!/usr/bin/env bash
# An emulator run must never reach the owner's usage figures (Expo Observe). Two checks, each of
# which fails the workflow:
#   no-reports.sh apk <file>   the app packed the closed port of no-reports.gradle as its address
#   no-reports.sh log <file>   every send the phone logged (EventDispatcher.kt) went to that port
set -uo pipefail
kind="$1"
file="$2"
nowhere='http://127.0.0.1:9/'
fail() { echo "::error::$1"; exit 1; }

check_apk() {
  local url
  url=$(unzip -p "$file" assets/app.config 2>/dev/null | jq -r '.extra.eas.observe.endpointUrl // "unset"')
  echo "NO-REPORTS $(basename "$file") reports to: ${url:-unknown}"
  [ "$url" = "$nowhere" ] || fail 'the test app could send usage reports to Expo'
}

check_log() {
  local sends
  [ -s "$file" ] || fail 'no phone log: nothing shows where the usage reports went'
  sends=$(grep -aoE 'Sending events to [^ ]+' "$file" || true)
  echo "NO-REPORTS $(grep -c . <<< "$sends" || true) tries, by address:"
  sort <<< "$sends" | uniq -c
  if grep . <<< "$sends" | grep -qvF "Sending events to $nowhere"; then
    fail 'the test app sent usage reports to another host'
  fi
}

"check_$kind"

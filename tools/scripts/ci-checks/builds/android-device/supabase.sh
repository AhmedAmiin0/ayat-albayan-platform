#!/usr/bin/env bash
# Local Supabase for a job of android-device.yml: `supabase.sh start` in the background of the
# builds, then `supabase.sh wait`, which also writes the e2e env files.
set -euo pipefail
log="$RUNNER_TEMP/supabase.log"
rc="$RUNNER_TEMP/supabase.rc"

up() { pnpm supabase start -x "$SUPABASE_EXCLUDE"; }

run() {
  local code=0
  up || { pnpm supabase stop --no-backup; up; } || code=$?
  echo "$code" > "$rc"
}

ready() {
  for _ in $(seq 1 300); do [ -f "$rc" ] && break; sleep 1; done
  tail -30 "$log"
  test "$(cat "$rc" 2> /dev/null)" = 0
  pnpm env:local
}

case "$1" in
  start) run > "$log" 2>&1 & ;;
  wait) ready ;;
esac

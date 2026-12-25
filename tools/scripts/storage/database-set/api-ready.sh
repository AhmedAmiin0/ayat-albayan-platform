#!/usr/bin/env bash
# Starts the built api with the file that `pnpm env:local` wrote and asks /ready, which reads a row.
# Ready with SUPABASE_ROWS_URL and SUPABASE_SECRET_KEY of the file although the older settings are
# wrong, not ready with either of the two wrong: so the journeys after it really go by them.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/../../../../apps/api"
# No jobs, and no way to the live currency service. The port is of no other local server.
export PORT=3200 APP_ROLE=api FX_API_URL=http://127.0.0.1:9/ SHUTDOWN_DRAIN_MS=0
words="$(mktemp)"
running=''

stop() {
  [ -n "$running" ] || return 0
  kill "$running" 2> /dev/null || true
  wait "$running" 2> /dev/null || true
  running=''
}
trap 'stop; rm -f "$words"' EXIT

fail() {
  tail -n 20 "$words"
  echo "::error::$1"
  exit 1
}

answer() {
  curl -s --noproxy '*' -o /dev/null -m 10 -w '%{http_code}' "http://127.0.0.1:$PORT/$1" || true
}

wait_up() {
  for _ in {1..60}; do
    [ "$(answer health)" != 200 ] || return 0
    sleep 1
  done
  fail "the api did not start with $1"
}

# tells <what it gets> <the code of /ready> [name=value of the shell, which wins over the file]
tells() {
  local code
  env "${@:3}" node --env-file-if-exists=.env dist/main.js > "$words" 2>&1 &
  running=$!
  wait_up "$1"
  code="$(answer ready)"
  [ "$code" = "$2" ] || fail "the api with $1: /ready says $code, not $2"
  stop
  echo "the api with $1: /ready says $2"
}

# An address of the set's own network that no part has.
NOBODY=http://10.254.54.11:8000
tells 'the new settings alone' 200 SUPABASE_URL=$NOBODY SUPABASE_SERVICE_ROLE_KEY=invented
tells 'a wrong SUPABASE_ROWS_URL' 503 SUPABASE_ROWS_URL=$NOBODY
tells 'a wrong SUPABASE_SECRET_KEY' 503 SUPABASE_SECRET_KEY=invented

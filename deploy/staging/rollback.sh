#!/bin/sh
# Back to the previous version after a failed deploy (docs/09 «Two API copies + one worker» → «Roll back»). Run in
# /opt/ayat-albayan-staging, inside the deploy lock (the workflow: `sh roll.sh || { sh rollback.sh; exit 1; }`).
# Puts back src.old and the previous compose file, roll.sh and lb/Caddyfile (this file itself is never rewritten
# while it runs), then rolls the previous layout. Ends with 127.0.0.1:3110 answering /health, or fails loudly.
# Touches only this compose project (ayat-albayan-staging): never another container, image, the host Caddy or /opt/wacrm.
set -eu
cd "$(dirname "$0")"
PROJECT=ayat-albayan-staging
dc() { docker compose -p "$PROJECT" "$@"; }

# Did the roll that this same shell started end before it replaced anything (roll.sh, .roll-untouched)?
UNTOUCHED=no
[ "$(cat .roll-untouched 2>/dev/null || true)" != "$PPID" ] || UNTOUCHED=yes
rm -f .roll-untouched

if [ "$UNTOUCHED" = yes ] && [ ! -d src.old ]; then
  echo 'staging: no previous files (the first deploy); nothing had been replaced, so nothing is rolled'
  exit 0
fi
[ -d src.old ] || { echo '::error::no src.old: nothing to roll back to'; exit 1; }
# The image is about to change: unknown until a roll that ends well writes it again (roll.sh).
rm -f .api.sha
rm -rf src.bad && mv src src.bad && mv src.old src
for f in docker-compose.yml roll.sh lb/Caddyfile; do [ ! -f "$f.old" ] || cat "$f.old" > "$f"; done

if [ "$UNTOUCHED" = yes ]; then
  echo 'staging: the previous files are back; nothing had been replaced, so nothing is rolled'
  exit 0
fi

# This project's containers of one service (any state).
ids() { docker ps -aq --filter "label=com.docker.compose.project=$PROJECT" --filter "label=com.docker.compose.service=$1"; }

# SIGTERM and up to 30 s each (requests in flight, a PDF render), then remove.
stop() {
  for s in "$@"; do
    c=$(ids "$s")
    [ -n "$c" ] || continue
    # Explicit exit: set -e does not stop on a failure inside a list. A worker that will not stop must never
    # see the single container (which runs every job) start beside it.
    # shellcheck disable=SC2086
    docker stop -t 30 $c >/dev/null && docker rm $c >/dev/null || {
      echo "::error::could not stop $s: the previous container is NOT started (fix by hand, docs/09 «Roll back»)"
      exit 1
    }
  done
}

if grep -q '^  ayat-lb:' docker-compose.yml; then
  # The previous layout was this one: roll it again (roll.sh refuses code from before APP_ROLE). A previous
  # compose file without ayat-pdf had no chat PDF previews: its roll.sh removes that container as an orphan.
  # Code from before the worker lease (no label in its Dockerfile, docs/09 «Worker handover») would run its jobs
  # beside this worker: built first (the jobs go on meanwhile; its roll.sh then finds the image cached), every
  # worker stops, and only then does its roll.sh start one.
  if ! grep -qs 'ayat.worker-lease' src/apps/api/Dockerfile; then
    dc build ayat-worker
    stop ayat-worker
  fi
  # Not asked for a row: the roll that failed had read one, and code from before the check has no script for it.
  ROW_CHECK=no sh roll.sh
else
  # The previous layout was the single ayat-api container (every job + 3110). Build first (the new copies keep
  # serving meanwhile), then the worker (the one job runner) and the LB (it holds 3110) stop BEFORE the single
  # container starts, so jobs never run in two processes; the API copies and the PDF sandbox stop after it (no
  # jobs there).
  dc build
  stop ayat-worker ayat-lb
  dc up -d
  stop ayat-api-a ayat-api-b ayat-api-c ayat-api-d ayat-pdf
  curl -fsS --retry 60 --retry-delay 2 --retry-all-errors http://127.0.0.1:3110/health
  echo
  docker image prune -f --filter "label=com.docker.compose.project=$PROJECT" >/dev/null
fi
echo "staging rolled back: $(dc ps --format '{{.Service}}={{.Status}}' | tr '\n' ' ')"

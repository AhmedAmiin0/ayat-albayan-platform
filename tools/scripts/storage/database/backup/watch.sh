#!/usr/bin/env bash
# db-backup.yml, step «Tell the watcher» (docs/backups.md): a service outside GitHub that writes to
# a person when these calls stop. In: WATCH_URL, empty until it is set up. Never red: the copy is
# safe already, and a call that is missing rings at the watcher by itself.
set -euo pipefail

[ -n "${WATCH_URL:-}" ] || exit 0

# Whoever knows the address can keep the watcher quiet, so no word of curl reaches the log.
if curl --fail --max-time 10 --retry 2 --retry-delay 2 --retry-all-errors "$WATCH_URL" \
  > /dev/null 2>&1; then
  echo "the watcher knows about the new copy"
else
  echo "::warning::the watcher did not answer; the copy itself is safe (docs/backups.md)"
fi

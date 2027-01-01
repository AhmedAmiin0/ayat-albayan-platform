#!/usr/bin/env bash
# Can anything go out by itself now? One good or one red sentence, also about the real new project,
# where a person would have to compare lines by eye (docs/backups.md). It changes nothing.
# Usage: sending-check.sh held|free. held: after sending-off.sql · free: after
# sending-on-worker.sql, when the worker may start and the rest is still off. In: WORK · TARGET_URL.
# File: $WORK/sending-now.txt, the answer of sending-check.sql.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"

state="${1:-}"
[ "$state" = held ] || [ "$state" = free ] ||
  fail "say held (after sending-off.sql) or free (after sending-on-worker.sql)"
answer="$WORK/sending-now.txt"
ask -f "$here/sql/sending-check.sql" > "$answer" ||
  fail "sending-check.sql did not run through ($(why))"

told() { sed -nE "s/^$1\|(.+)$/\1/p" "$answer"; }
ready="$(told ready)" switches="$(told switches)" lease="$(told lease)"
[ -n "$ready" ] && [ -n "$switches" ] && [ -n "$lease" ] ||
  fail "the answer of sending-check.sql cannot be read"

[ "$ready" = 0 ] || fail "something could still go out: run sending-off.sql again"
[ "$switches" = 0 ] || fail "a switch is still on: run sending-off.sql again"

declare -A wrong=(
  [held]="a worker could still start: run sending-off.sql again"
  [free]="no worker can start: run sending-on-worker.sql"
)
declare -A good=([held]="no worker can start" [free]="the worker may start")
[ "$lease" = "$state" ] || fail "${wrong[$state]}"
echo "good: nothing goes out by itself, and ${good[$state]}"

#!/usr/bin/env bash
# Tries sending-off.sql and sending-on-*.sql on restored rows, so that they work on the day a
# person needs them (docs/backups.md; there he runs the files by hand). Prints no number.
# In: WORK · TARGET_URL, a local database with restored rows; it is changed, so compare first.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"

: "${TARGET_URL:?the address of the database with the restored rows}"
is_local || fail "this trial runs only on a local database; on a real one run the files by hand"
folder="$WORK/sending"
mkdir -p "$folder"

run() {
  ask -f "$here/sql/$1.sql" > "$folder/$2.txt" || fail "$1.sql did not run through ($(why))"
}
look() { run sending-check "$1"; }
told() { sed -nE "s/^$2\|(.+)$/\1/p" "$folder/$1.txt"; }
expect() { [ "$(told "$1" "$2")" = "$3" ] || fail "$4"; }

look before
kept="$(told before kept)"
values="$(told before values)"
[ -n "$kept" ] && [ -n "$values" ] || fail "the answer of sending-check.sql cannot be read"

for time in first second; do
  run sending-off "off-$time"
  look "$time"
  expect "$time" kept "$kept" "after sending-off.sql rows were lost"
  expect "$time" ready 0 "after sending-off.sql something could still go out"
  expect "$time" switches 0 "after sending-off.sql a switch is still on"
  expect "$time" lease held "after sending-off.sql a worker could still start"
done
cmp -s "$folder/off-first.txt" "$folder/off-second.txt" ||
  fail "sending-off.sql does not remember the same the second time"

for time in back again; do
  run sending-on-switches on
  look "$time"
  expect "$time" values "$values" "after sending-on-switches.sql the values are not as they were"
  expect "$time" lease held "after sending-on-switches.sql a worker could start too early"
done

run sending-on-worker on
look end
expect end kept "$kept" "after sending-on-worker.sql rows were lost"
expect end lease free "after sending-on-worker.sql no worker can start"

echo "sending goes off and on again: everything is held, then every value is as before"

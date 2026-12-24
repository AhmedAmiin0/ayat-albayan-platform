#!/usr/bin/env bash
# Tries the sending-*.sql on restored rows in the order of the way back, so that they work on the
# day a person needs them (docs/backups.md; there he runs the files by hand). Prints no number.
# In: WORK · TARGET_URL, a local database with restored rows; it is changed, so compare first.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"

: "${TARGET_URL:?the address of the database with the restored rows}"
is_local || fail "this trial runs only on a local database; on a real one run the files by hand"
folder="$WORK/sending"
mkdir -p "$folder"

run() {
  ask "${@:3}" -f "$here/sql/$1.sql" > "$folder/$2.txt" ||
    fail "$1.sql did not run through ($(why))"
}
look() { run sending-check "$1"; }
told() { sed -nE "s/^$2\|(.+)$/\1/p" "$folder/$1.txt"; }
expect() { [ "$(told "$1" "$2")" = "$3" ] || fail "$4"; }
# In the words that a person gets on the day itself.
silent() {
  local said
  said="$(bash "$here/sending-check.sh" "$1")" || { echo "$said"; exit 1; }
  mv "$WORK/sending-now.txt" "$folder/$2.txt"
}

look before
kept="$(told before kept)"
values="$(told before values)"
[ -n "$kept" ] && [ -n "$values" ] || fail "the answer of sending-check.sql cannot be read"

for time in first second; do
  run sending-off "off-$time"
  silent held "$time"
  expect "$time" kept "$kept" "after sending-off.sql rows were lost"
done
cmp -s "$folder/off-first.txt" "$folder/off-second.txt" ||
  fail "sending-off.sql does not remember the same the second time"

run sending-on-worker on
silent free worker

for time in back again; do
  run sending-on-switches on
  look "$time"
  expect "$time" values "$values" "after sending-on-switches.sql the values are not as they were"
done

run sending-held held
for kind in message event; do
  first="$(grep -m 1 "^$kind|" "$folder/held.txt" || true)"
  [ -n "$first" ] || continue
  IFS='|' read -r _ name _ <<< "$first"
  run sending-held-go gone -v kind="$kind" -v name="$name"
  run sending-held held
  ! grep -qF "$kind|$name|" "$folder/held.txt" ||
    fail "after sending-held-go.sql something of this kind is still held"
done

look end
expect end kept "$kept" "after the sending came back rows were lost"

echo "sending goes off and on again: everything is held, then every value is as before"

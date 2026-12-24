#!/usr/bin/env bash
# A lock for one run only: its private half stays in $WORK and dies with it. The nightly copy is
# locked for the public half as well, so that this run can open the very file of the night.
# In: WORK. Files: $WORK/key.txt, $WORK/public/recipient.txt (the only one that may leave).
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
source "$here/../keys.sh"

key="$WORK/key.txt"
# Without -pq age 1.3 still makes the old kind, which age refuses beside the owner's key.
age-keygen -pq -o "$key" > /dev/null 2>> "$errors" ||
  fail "no key for this run: age-keygen failed"
recipient="$(age-keygen -y "$key" 2>> "$errors")" || fail "no key for this run: it cannot be read"
is_public_key "$recipient" || fail "no key for this run: its public half is odd"

mkdir -p "$WORK/public"
echo "$recipient" > "$WORK/public/recipient.txt"
echo "a key for this run is made"

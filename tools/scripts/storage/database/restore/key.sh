#!/usr/bin/env bash
# A lock for one run only: its private half stays in $WORK and dies with it. The nightly copy is
# locked for the public half as well, so that this run can open the very file of the night.
# In: WORK. Files: $WORK/key.txt, $WORK/public/recipient.txt (the only one that may leave).
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"

key="$WORK/key.txt"
age-keygen -o "$key" > /dev/null 2>> "$errors" || fail "no key for this run: age-keygen failed"
recipient="$(age-keygen -y "$key" 2>> "$errors")" || fail "no key for this run: it cannot be read"
[[ "$recipient" =~ ^age1[0-9a-z]{58}$ ]] || fail "no key for this run: its public half is odd"

mkdir -p "$WORK/public"
echo "$recipient" > "$WORK/public/recipient.txt"
echo "a key for this run is made"

#!/usr/bin/env bash
# Read by the scripts that lock a file or take a public key from somebody (docs/backups.md).
# Anybody can fetch a locked copy and keep it for years. So only the new kind of key locks one: it
# is made to hold against quantum computers too. age refuses to mix it with the old kind.
# Out: OWNER_KEYS, the file with the owner's public keys. A trial gives another one.
OWNER_KEYS="${OWNER_KEYS:-$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/owner-keys.txt}"

# Exactly the text that age gives for a public key of the new kind, without a sign before or after.
is_public_key() {
  local LC_ALL=C
  [ "${#1}" = 1959 ] && [[ "$1" =~ ^age1pq1[02-9ac-hj-np-z]+$ ]]
}

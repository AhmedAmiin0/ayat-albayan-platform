#!/usr/bin/env bash
# Read first by start.sh and update.sh. In: SET_KEYS, the file keys/cli.ts made; SET_DATA, the
# folder of the data; more in README.md.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
errors="$(mktemp)"
trap 'rm -f "$errors"' EXIT

fail() {
  echo "::error::$1 (deploy/database/README.md)"
  exit 1
}

names_in() { sed -nE 's/^([A-Z][A-Z0-9_]*)=.+$/\1/p' "$1"; }
version_of() { sed -n "s/^$1=//p" "$here/versions.env"; }

check_keys() {
  [ -f "${SET_KEYS:-}" ] || fail "SET_KEYS must name the file with the keys"
  [[ "$(stat -c %a "$SET_KEYS")" == *00 ]] || fail "others can read the file with the keys"
  local missing
  missing="$(grep -v 'image:' "$here/compose.yml" | grep -oE '\$\{[A-Z_]+:\?\}' | tr -d '${:?}' |
    sort -u | grep -vxF -e SET_DATA -f <(names_in "$SET_KEYS") | paste -sd ' ' || true)"
  [ -z "$missing" ] || fail "the file with the keys has no value for: $missing"
}

check_data() {
  [[ "${SET_DATA:-}" == /* ]] || fail "SET_DATA must be the absolute path of the folder of the data"
  [ ! -d "$SET_DATA" ] || [[ "$(stat -c %a "$SET_DATA")" == *00 ]] ||
    fail "others can enter the folder of the data: chmod 700"
}

# Docker's ports go past the firewall of the machine, and the gateway speaks without TLS.
check_door() {
  [[ ! "${SET_DOOR_ADDRESS:-127.0.0.1}" =~ ^(0+(\.0+)*|\[?::\]?|\*)$ ]] ||
    fail "SET_DOOR_ADDRESS must be one address of a private network, not all of them"
}

# A value of the shell would win over the same name in the two files.
forget_shell() {
  local name
  for name in $(names_in "$here/versions.env") $(names_in "$SET_KEYS"); do unset "$name"; done
}

# The words of docker can quote a setting: they go to $errors, and why() tells what is safe of them.
compose() {
  docker compose --env-file "$here/versions.env" --env-file "$SET_KEYS" -f "$here/compose.yml" "$@" \
    2>> "$errors"
}

# Lines without a setting, a list or an address, with every key and password blotted out.
why() {
  grep -vE '[={]|://' "$errors" | tail -n 20 |
    awk 'NR == FNR { i = index($0, "="); if (i && length($0) - i > 7) hide[substr($0, i + 1)]; next }
      { for (word in hide) while (i = index($0, word))
          $0 = substr($0, 1, i - 1) "***" substr($0, i + length(word)); print "| " $0 }' \
      "$SET_KEYS" - || true
}

stop_with() {
  why
  fail "$1"
}

check_keys
check_data
check_door
forget_shell

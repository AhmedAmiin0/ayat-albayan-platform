#!/usr/bin/env bash
# Read first by start.sh, update.sh and own-versions.sh. In: SET_KEYS, the file keys/cli.ts made; SET_DATA, the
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
# The number between the name of an image and its fingerprint, without the «v».
number_of() { version_of "$1" | sed -E 's/^[^:]+:v?([^@]+)@.*$/\1/'; }
# The last number with a point in what a program tells of itself; nothing when it tells none.
last_number() { grep -oE '[0-9]+(\.[0-9]+)+' | tail -n 1 || true; }
# The names that compose.yml asks for and has no value of its own for.
asked_names() {
  grep -v 'image:' "$here/compose.yml" | grep -oE '\$\{[A-Z_]+:\?\}' | tr -d '${:?}' | sort -u |
    grep -vx SET_DATA
}

check_keys() {
  [ -f "${SET_KEYS:-}" ] || fail "SET_KEYS must name the file with the keys"
  [[ "$(stat -c %a "$SET_KEYS")" == *00 ]] || fail "others can read the file with the keys"
  local missing other
  missing="$(asked_names | grep -vxF -f <(names_in "$SET_KEYS") | paste -sd ' ' || true)"
  [ -z "$missing" ] || fail "the file with the keys has no value for: $missing"
  # Docker reads this file as well, in more ways to write a line than one.
  other="$(sed -E 's/[=:].*//' "$SET_KEYS" | grep -oE '\b(SET|COMPOSE)_[A-Z_]+' |
    grep -vxF -f <(asked_names) || true)"
  [ -z "$other" ] ||
    fail "the file with the keys may hold keys only: a setting of the set belongs in the shell"
}

check_data() {
  [[ "${SET_DATA:-}" == /* ]] || fail "SET_DATA must be the absolute path of the folder of the data"
  [ ! -d "$SET_DATA" ] || [[ "$(stat -c %a "$SET_DATA")" == *00 ]] ||
    fail "others can enter the folder of the data: chmod 700"
}

# Docker's ports go past the firewall of the machine, and the gateway speaks without TLS.
check_door() {
  local n='\.(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9]?[0-9])'
  local own="127\.0\.0\.1|10$n$n$n|172\.(1[6-9]|2[0-9]|3[01])$n$n|192\.168$n$n"
  local shared="100\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])$n$n"
  [[ "${SET_DOOR_ADDRESS:-127.0.0.1}" =~ ^($own|$shared)$ ]] ||
    fail "SET_DOOR_ADDRESS must be 127.0.0.1 or one IPv4 address of a private network"
}

# A value of the shell would win over the same name in the two files, or name another project.
forget_shell() {
  local name
  unset COMPOSE_PROJECT_NAME COMPOSE_FILE COMPOSE_PROFILES COMPOSE_REMOVE_ORPHANS
  for name in $(names_in "$here/versions.env") $(names_in "$SET_KEYS"); do unset "$name"; done
}

# The words of docker can quote a setting: they go to $errors, and why() tells what is safe of them.
compose() {
  docker compose -p ayat-database --env-file "$here/versions.env" --env-file "$SET_KEYS" \
    -f "$here/compose.yml" "$@" 2>> "$errors"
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

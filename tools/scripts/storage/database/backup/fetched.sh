#!/usr/bin/env bash
# db-backup.yml, step «Check the fetched file» (docs/backups.md): a store that missed the last copy
# gets the same file. This looks whether it came back whole; a dump is never made here.
# In: backup/ as the download left it. Out: name = ayat-db-<UTC time>, as dump.sh gave it.
set -euo pipefail
shopt -s nullglob dotglob

refuse() {
  echo "::error::the last copy cannot be sent on: $1. No new dump was made; start the workflow by" \
    "hand to make one (docs/backups.md)"
  exit 1
}

found=(backup/*)
dump="${found[0]:-}"
# The name goes into the step's outputs, so only the exact form that dump.sh writes gets through.
[[ "${#found[@]}" -eq 2 && "${found[1]}" == "$dump.sha256" &&
  "$dump" =~ ^backup/(ayat-db-[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{4}Z)\.dump\.age$ ]] ||
  refuse "the download does not hold exactly one dump and its checksum"
name="${BASH_REMATCH[1]}"

expected="$(cat "$dump.sha256")"
actual="$(cd backup && sha256sum "$name.dump.age" 2> /dev/null)" || actual=failed
[ "$actual" = "$expected" ] || refuse "its checksum does not fit"

echo "name=$name" >> "$GITHUB_OUTPUT"
echo "fetched: $name.dump.age, checksum right"

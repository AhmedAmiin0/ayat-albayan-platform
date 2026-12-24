#!/usr/bin/env bash
# db-backup.yml, step «Lock the vault's entries» (docs/backups.md): the platform's keys, which the
# dump does not hold, locked for the keys of owner-keys.txt. In: DB_URL PSQL NAME (of the dump, from
# dump.sh or fetched.sh); TEST_RECIPIENT, one more lock, for the restore test.
# Files: vault/<NAME>.vault.age and its .sha256. Never in backup/: that folder becomes a public
# file of the run, and this one goes to the private stores only.
set -euo pipefail
umask 077
source "$(dirname "${BASH_SOURCE[0]}")/../keys.sh"
export PGCONNECT_TIMEOUT=20

file="${NAME:?}.vault.age"
locked="$RUNNER_TEMP/$file"
errors="$RUNNER_TEMP/vault.err"
recipients=(-R "$OWNER_KEYS" ${TEST_RECIPIENT:+-r "$TEST_RECIPIENT"})

# The programs' own words may carry the address or a value: they never reach the log.
ask() {
  "${PSQL:-}" -X -A -t -q -v ON_ERROR_STOP=1 --dbname="$DB_URL" \
    -c "$1 from vault.decrypted_secrets" 2>> "$errors"
}

fail() { echo "::error::the vault's entries are in no copy: $1 (docs/backups.md)"; exit 1; }

counts="$(ask 'select count(*), count(decrypted_secret)')" || counts=unknown
[[ "$counts" =~ ^([0-9]{1,6})\|([0-9]{1,6})$ ]] || fail "could not count them"
total="${BASH_REMATCH[1]}"
readable="${BASH_REMATCH[2]}"
[ "$total" -gt 0 ] || fail "0 entries found"
[ "$readable" -eq "$total" ] || fail "only $readable of $total entries could be opened"

# grep lets every line through and fails when there is none: an empty answer is never a green copy.
ask "select json_agg(json_build_object('id', id, 'name', name, 'description', description,
  'secret', decrypted_secret) order by name)" \
  | grep -a . | age "${recipients[@]}" > "$locked" 2>> "$errors" ||
  fail "could not lock them ($(wc -l < "$errors") error lines kept out of the log)"

# Whatever lies in vault/ is sent to the stores, so the pair goes there only when it is whole.
(cd "$RUNNER_TEMP" && sha256sum "$file" > "$file.sha256") 2>> "$errors" ||
  fail "could not make the checksum"
mkdir -p vault
mv "$locked" "$locked.sha256" vault/
echo "vault: entries locked: $total"

#!/usr/bin/env bash
# db-backup.yml, step «List the names of the saved keys» (docs/backups.md): the job «restore» asks
# whether the vault holds every key that the restored rows need. It gets their names only: the
# vault's own file is locked for the owner alone. A name can carry the id of a WhatsApp number, and
# this file is a public one of the run, so it is locked for the key of the test and for nobody else.
# In: DB_URL TEST_RECIPIENT PSQL NAME (of the dump). File: names/<NAME>.names.age.
# Yellow when it fails, not red: the copy of the night is good, the job «restore» says the rest.
set -euo pipefail
umask 077
export PGCONNECT_TIMEOUT=20

: "${TEST_RECIPIENT:?the lock of the restore test}"
file="${NAME:?the name of the dump}.names.age"
errors="$RUNNER_TEMP/names.err"
: > "$errors"

# grep fails when there is no line: an empty list would look like a vault without a key.
if ! "${PSQL:-}" -X -A -t -q -v ON_ERROR_STOP=1 --dbname="$DB_URL" \
  -c 'select name from vault.secrets where name is not null order by name' 2>> "$errors" \
  | grep -a . | age -r "$TEST_RECIPIENT" > "$RUNNER_TEMP/$file" 2>> "$errors"; then
  echo "::warning::the restore test of this night gets no names of the saved keys" \
    "($(wc -l < "$errors") error lines kept out of the log) (docs/backups.md)"
  exit 1
fi
mkdir -p names
mv "$RUNNER_TEMP/$file" names/
echo "the names of the saved keys are locked for the restore test"

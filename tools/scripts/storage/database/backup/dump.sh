#!/usr/bin/env bash
# db-backup.yml, step «Dump and encrypt» (docs/backups.md): the only step that reads the whole
# database, and it locks it for the keys of owner-keys.txt.
# In: DB_URL PG_DUMP; TEST_RECIPIENT, one more lock, for the restore test.
# Out: name = ayat-db-<UTC time>. Files: backup/<name>.dump.age and its .sha256, nothing else:
# that folder becomes a public file of the run.
set -euo pipefail
umask 077
source "$(dirname "${BASH_SOURCE[0]}")/../keys.sh"
# The weekly test compares the rows as text, and a moment is the same text only in one zone.
export PGTZ=UTC

name="ayat-db-$(date -u +%Y-%m-%dT%H%MZ)"
file="$name.dump.age"
locked="$RUNNER_TEMP/$file"
errors="$RUNNER_TEMP/dump.err"
count="$RUNNER_TEMP/dump.bytes"
recipients=(-R "$OWNER_KEYS" ${TEST_RECIPIENT:+-r "$TEST_RECIPIENT"})
schemas=(--schema=public --schema=auth --schema=supabase_migrations --schema=wa_import)

# The plain dump only ever flows through the pipe into age. A schema that is gone does not stop
# the night: without --strict-names pg_dump goes on with the others.
if ! { "$PG_DUMP" --dbname="$DB_URL" --format=custom "${schemas[@]}" \
  | tee >(wc -c > "$count") | age "${recipients[@]}" > "$locked"; } 2> "$errors"; then
  # Both programs' own words may name the host or the address: only their number is shown.
  echo "::error::pg_dump or age failed ($(wc -l < "$errors") error lines kept out of the log);" \
    "test the connection from a trusted machine (docs/backups.md)"
  exit 1
fi

# The count is written by a side process: give it a moment to land.
for _ in $(seq 50); do [ -s "$count" ] && break; sleep 0.1; done
plain="$(tr -d ' ' < "$count")"
if [ "${plain:-0}" -eq 0 ]; then echo "::error::pg_dump wrote nothing (docs/backups.md)"; exit 1; fi

if ! (cd "$RUNNER_TEMP" && sha256sum "$file" > "$file.sha256") 2>> "$errors"; then
  echo "::error::the checksum of the dump could not be made (docs/backups.md)"
  exit 1
fi
mkdir -p backup
mv "$locked" "$locked.sha256" backup/
echo "name=$name" >> "$GITHUB_OUTPUT"
# A key that nobody asked for can open every copy: the number is there for a person to notice.
echo "backup: $file, $(stat -c%s "backup/$file") bytes encrypted," \
  "keys of owner-keys.txt that open it: $(grep -c '^age1pq1' "$OWNER_KEYS")"

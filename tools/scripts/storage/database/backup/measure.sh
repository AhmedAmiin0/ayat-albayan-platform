#!/usr/bin/env bash
# db-backup.yml, step «Log the database size» (docs/backups.md). In: DB_URL PSQL. Out: mb, whole
# megabytes, empty when unknown. A size that cannot be read never stops the dump: always green.
set -euo pipefail
export PGCONNECT_TIMEOUT=20

# psql's own message may name the host: it is dropped, the dump step reports a dead connection.
bytes="$(timeout 60 "$PSQL" -X -A -t -q --dbname="$DB_URL" \
  -c 'select pg_database_size(current_database())' 2> /dev/null || true)"

if ! [[ "$bytes" =~ ^[1-9][0-9]{0,14}$ ]]; then
  echo "mb=" >> "$GITHUB_OUTPUT"
  echo "::warning::could not read the database size (docs/backups.md)"
  exit 0
fi

mb=$((bytes / 1024 / 1024))
echo "mb=$mb" >> "$GITHUB_OUTPUT"
echo "database size: $mb MB"

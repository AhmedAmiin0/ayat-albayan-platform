#!/usr/bin/env bash
# Asks the opened copy and the database that was filled from it the same questions, and is red for
# any difference (docs/backups.md). The program that compares prints totals, never a row.
# In: WORK with the opened copy · TARGET_URL as the user postgres · REPORT, a file for its counts.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"

folder="$WORK/compare"
mkdir -p "$folder"
# A target without wa_import is no error: pg_dump goes on with the other two.
SCHEMAS+=,wa_import
same_schemas=(--schema=public --schema=auth --schema=wa_import)

from_target() {
  "$PG_BIN/pg_dump" "$1" "${same_schemas[@]}" "${@:2}" --dbname="$TARGET_URL" 2>> "$errors"
}
rows_into() { program dump-text/rows-cli.ts "$folder/$1-rows.json"; }

row_entries > "$folder/rows.list" || fail "the copy has no rows to compare"
from_copy --data-only -L "$folder/rows.list" | rows_into copy ||
  fail "the rows of the copy cannot be read ($(why))"
from_target --data-only --exclude-table=auth.schema_migrations | rows_into target ||
  fail "the rows of the restored database cannot be read ($(why))"

# Without the key both texts would carry a random word of their own.
entries '' | grep -v ' supabase_migrations ' > "$folder/schema.list"
from_copy --schema-only --restrict-key=n2 -L "$folder/schema.list" > "$folder/copy-schema.sql" ||
  fail "the tables of the copy cannot be read ($(why))"
from_target --schema-only --restrict-key=n2 > "$folder/target-schema.sql" ||
  fail "the tables of the restored database cannot be read ($(why))"

ask -f "$here/sql/links.sql" > "$folder/links.txt" || fail "the links cannot be counted ($(why))"
ask -f "$here/sql/outside.sql" > "$folder/outside.txt" ||
  fail "what stands outside the copied schemas cannot be read ($(why))"
ask -c 'select rolname from pg_roles' > "$folder/roles.txt" ||
  fail "the restored database does not tell its roles ($(why))"

program compare/cli.ts "$folder"

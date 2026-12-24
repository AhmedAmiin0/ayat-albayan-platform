#!/usr/bin/env bash
# Puts the rows of the opened copy into a database that has the tables already (docs/backups.md):
# everything in one transaction, so that a stop leaves the target as it was. Can run again.
# In: WORK with the opened copy · TARGET_URL as the user postgres · REPLACE from a person who wants
#     a database elsewhere emptied for this copy: the exact number of logins it holds now, so that
#     a wrong address is noticed. One that somebody works with is never emptied.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"

folder="$WORK/load"
load="$folder/load.sql"
mkdir -p "$folder"

copied_at="$(cat "$WORK/copied-at.txt" 2>> "$errors")" || true
[[ "$copied_at" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:00Z$ ]] ||
  fail "nobody can tell when this copy was made: open it with open.sh first"
ask -v copied_at="$copied_at" -f "$here/sql/target.sql" > "$folder/target.txt" ||
  fail "the database to fill does not answer ($(why))"
told() { sed -n "s/^$1|//p" "$folder/target.txt"; }
for what in extra empty worker younger; do
  [[ "$(told "$what")" =~ ^[tf]$ ]] || fail "the database to fill does not say what it holds"
done
logins="$(told logins)"
[[ "$logins" =~ ^[0-9]+$ ]] || fail "the database to fill does not say what it holds"

# Which one it is helps the person who typed the address; the public log must not know.
target="this database ($(told place))"
wanted="$logins"
if [ "${CI:-}" = true ]; then
  target="this database"
  wanted="<the number of its logins>"
fi
in_use() { ! is_local && [ "$(told "$1")" = t ]; }
! in_use worker || fail "a worker runs on $target: somebody works with it, it stays as it is"
! in_use younger ||
  fail "$target holds rows younger than this copy: somebody works with it, it stays as it is"
is_local || [ "$(told empty)" = t ] || [ "${REPLACE:-}" = "$logins" ] ||
  fail "$target is not the local one and not empty: only REPLACE=$wanted empties it"

# wa_import came by hand, no migration makes it: whole when it is missing, else only its rows.
extra="$folder/extra.list"
rights="$folder/extra-rights.list"
entries '([A-Z ]+ wa_import |[A-Z ]+ - (SCHEMA )?wa_import )' > "$folder/whole.txt"
grep -aE '^[0-9; ]+(DEFAULT )?ACL ' "$folder/whole.txt" > "$rights" || true
grep -avE '^[0-9; ]+(DEFAULT )?ACL ' "$folder/whole.txt" > "$extra" || true
if [ "$(told extra)" = t ] && [ -s "$extra" ]; then
  SCHEMAS+=,wa_import
  : > "$extra"
fi
row_entries > "$folder/rows.list" || fail "the copy has no rows to load"
# This function holds the moment its migration ran, on live long ago and here today: lessons that
# ended in between would count for nobody.
fixed="$folder/fixed.list"
entries 'FUNCTION public lesson_outcomes_since\(\) ' > "$fixed"

# First whole into a file: psql takes the end of a broken pipe for the end of a table, and would
# keep half of the rows. Only a SET command may switch the triggers off for the user postgres.
{
  echo "set session_replication_role = replica;"
  cat "$here/sql/truncate.sql"
} > "$load"
from_copy --data-only --no-owner --no-privileges -L "$folder/rows.list" >> "$load" ||
  fail "the rows of the copy cannot be read ($(why))"
# Put in the place of the one that stands here, it keeps its rights and the views that use it.
[ ! -s "$fixed" ] || from_copy --schema-only --no-owner --no-privileges -L "$fixed" |
  sed 's/^CREATE FUNCTION /CREATE OR REPLACE FUNCTION /' >> "$load" ||
  fail "the moment from which ended lessons count cannot be read ($(why))"
[ ! -s "$extra" ] || from_copy --no-owner -L "$extra" >> "$load" ||
  fail "the schema wa_import cannot be read ($(why))"
# No copy holds a role, and a right of one that is not here would stop the load: compare.sh tells
# how many rights that are.
ask -c 'select rolname from pg_roles' > "$folder/roles.txt" ||
  fail "the database to fill does not tell its roles ($(why))"
of_roles_here() {
  awk 'NR == FNR { here[$0]; next }
    / TO [^ ]+( WITH GRANT OPTION)?;$/ && /^(GRANT|ALTER DEFAULT PRIVILEGES) / {
      role = $0; sub(/( WITH GRANT OPTION)?;$/, "", role); sub(/^.* TO "?/, "", role)
      sub(/"$/, "", role); if (role != "PUBLIC" && !(role in here)) next
    } 1' "$folder/roles.txt" -
}
[ ! -s "$extra" ] || from_copy --no-owner -L "$rights" | of_roles_here >> "$load" ||
  fail "the rights of the schema wa_import cannot be read ($(why))"

# psql names the line of the file; for a row of a table that is the line that ends the table.
table_at() {
  awk -v stop="$1" '/^COPY / && !on { on = $2; next }
    NR == stop && on { print on; exit }
    /^\\\.$/ { on = "" }' "$load"
}
stopped_at() {
  local line table place="outside the rows"
  line="$(sed -nE '/^.*:([0-9]+): (ERROR|FATAL): .*$/{s//\1/p;q}' "$errors")"
  table="$(table_at "${line:-0}")"
  [ -z "$table" ] || place="in $(named "$table")"
  # In the public log the line would tell how many rows the table has.
  [ "${CI:-}" = true ] || place+=", line ${line:-unknown} of $load"
  echo "$place"
}

# For clean.sh: from here on a local database may hold the rows of a real copy.
! is_local || : > "$WORK/rows-are-local"
ask -v schemas="$SCHEMAS" --single-transaction -f "$load" > /dev/null ||
  fail "nothing was loaded: it stopped $(stopped_at) ($(why))"
rm "$load"
echo "the rows of $(cat "$folder"/*.list | grep -c ' TABLE DATA ') tables are loaded"

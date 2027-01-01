#!/usr/bin/env bash
# Read first by the restore scripts (docs/backups.md). The repository and every log are public: the
# words of psql, pg_dump, pg_restore and age can quote a row or the address, so they go to $errors,
# and the log gets their number and the SQLSTATE, nothing else.
# In: WORK, a new or an empty absolute folder for the opened copy, closed to others; clean.sh
#     removes all of it, so a folder with anything else in it is refused.
#     PG_BIN, the folder of the PostgreSQL 17 programs: older ones cannot read the copy.
#     MIGRATIONS_DIR, for a trial that must not touch this checkout.
#     SHOW_ERRORS=1, only in db-restore-check.yml, where every row is invented: a red step prints
#     what the programs said. No run for the real rows starts from a pull request.
set -euo pipefail
umask 077
# The same rows are the same text only in one zone, one encoding and one order.
export LC_ALL=C PGTZ=UTC PGCLIENTENCODING=UTF8 PGCONNECT_TIMEOUT=20

fail() {
  echo "::error::$1 (docs/backups.md)"
  exit 1
}

[[ "${WORK:-}" == /* ]] || fail "WORK must be the absolute path of a folder for the opened copy"
[ -e "$WORK/restore-folder" ] || [ -z "$(ls -A -- "$WORK" 2> /dev/null)" ] ||
  fail "WORK must be a new or an empty folder: clean.sh removes everything in it"
mkdir -p "$WORK"
chmod 700 "$WORK"
: > "$WORK/restore-folder"

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(cd "$here/../../../../.." && pwd)"
PG_BIN="${PG_BIN:-/usr/lib/postgresql/17/bin}"
export MIGRATIONS_DIR="${MIGRATIONS_DIR:-$root/packages/db/supabase/migrations}"
errors="$WORK/errors.txt"
: > "$errors"
copy="$WORK/copy.dump"
contents="$WORK/contents.txt"

# The sign before each line keeps GitHub from reading one as a command.
wording=(-v VERBOSITY=sqlstate -v SHOW_CONTEXT=never)
if [ "${SHOW_ERRORS:-}" = 1 ]; then
  [ "${GITHUB_EVENT_NAME:-}" = pull_request ] ||
    fail "SHOW_ERRORS=1 is only for the check with invented rows: it would print real ones"
  wording=(-v VERBOSITY=verbose -v SHOW_CONTEXT=errors)
  trap '[ "$?" = 0 ] || sed "s/^/| /" "$errors"' EXIT
fi

# What may be told of an error in $errors, or in the file named: a SQLSTATE is five signs and never
# holds a value.
why() {
  local state from="${1:-$errors}"
  state="$(sed -nE '/^.*(ERROR|FATAL): +([0-9A-Z]{5})(:.*)?$/{s//SQLSTATE \2, /p;q}' "$from")"
  echo "$state$(wc -l < "$from") error lines kept out of the log"
}

# Lines of the list of contents, `<id>; <oid> <oid> <type> <schema> <name> <owner>`, by a pattern
# that starts at the type. None is an answer too.
entries() { grep -aE "^[0-9]+; [0-9]+ [0-9]+ $1" "$contents" || true; }

# The opened copy as SQL text; the options say what of it.
from_copy() { "$PG_BIN/pg_restore" "$@" -f - "$copy" 2>> "$errors"; }

# One question to TARGET_URL, rows as plain text. The address stands in no line that is printed.
ask() {
  "$PG_BIN/psql" -X -q -A -t -v ON_ERROR_STOP=1 "${wording[@]}" \
    --dbname="${TARGET_URL:?the address of the database that is filled}" "$@" 2>> "$errors"
}

# A program of this folder, started where its packages are found. It says itself why it stops;
# what it could not say, a crash, is counted, without the warnings of the programs before it.
program() {
  local own="$WORK/program.txt"
  (cd "$root/tools/scripts" && node "storage/database/restore/$1" "${@:2}") \
    2> "$own" && return
  cat "$own" >> "$errors"
  [ ! -s "$own" ] || echo "$1: $(why "$own")"
  return 1
}

# The database that start.sh makes. Another address on this computer can be a tunnel to a real one.
LOCAL_URL='postgresql://postgres:postgres@127.0.0.1:54322/postgres'
is_local() { [ "$TARGET_URL" = "$LOCAL_URL" ]; }

# Does each port 54322 in this list of docker answer to this computer only?
only_here() { [[ "$1" == *127.0.0.1:54322-* && "$1" != *0.0.0.0:* && "$1" != *::* ]]; }

# The rows a copy brings back. Sign-in's own list of versions belongs to the target's server, and
# the list of migrations was compared before the start.
SCHEMAS=public,auth
row_entries() {
  entries "(TABLE DATA|SEQUENCE SET) (${SCHEMAS//,/|}) " |
    grep -vE ' TABLE DATA auth schema_migrations '
}

# Only a name that stands in our public migration files may stand in the public log.
named() {
  grep -rqwF -- "$1" "$MIGRATIONS_DIR" && echo "$1" ||
    echo "an object that stands in no migration file"
}

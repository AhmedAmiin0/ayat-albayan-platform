#!/usr/bin/env bash
# Takes away what a restore leaves on this machine (docs/backups.md): the folder with the opened
# copy and the key, and the local database with the restored rows, whose port and password anybody
# knows. The last step of every run, also of a stopped one; a person runs it when he is done.
# In: WORK · CI=true, or the sign that load.sh left: without both a local database is a person's own
#     and stays · MIGRATIONS_DIR for a trial.
# Without -e: each part runs even when the one before it failed.
set -uo pipefail
shopt -s nullglob

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(cd "$here/../../../../.." && pwd)"
migrations="${MIGRATIONS_DIR:-$root/packages/db/supabase/migrations}"
work="$(realpath -m -- "${WORK:-/}")"
red=0
problem() {
  echo "::error::$1 (docs/backups.md)"
  red=1
}

# The whole disk, a home and the checkout are never the folder of a restore. The sign restore-folder
# says that common.sh found it new or empty, so nothing in it is a person's own.
is_work_folder() {
  [[ "${WORK:-}" == /* && "$work" != / ]] &&
    [[ "$root/" != "$work"/* && "$(realpath -m -- "${HOME:-/}")/" != "$work"/* ]] &&
    [[ -e "$work/restore-folder" || -z "$(ls -A -- "$work")" ]]
}

# A migration file that a person has not committed yet stands nowhere else.
put_back() {
  local file
  for file in "$work"/aside/*.sql; do
    [ -e "$migrations/${file##*/}" ] || mv -- "$file" "$migrations/" || return 1
  done
}

remove_folder() {
  is_work_folder || return 1
  [ "${CI:-}" = true ] || put_back || return 1
  rm -rf -- "$work"
}

remove_database() {
  stop_database
  local stopped=$?
  # start.sh made it; without it nothing is open.
  docker network rm db-restore
  return "$stopped"
}

stop_database() {
  (export SUPABASE_TELEMETRY_DISABLED=1
    cd "$root" && pnpm --filter @ab/db exec supabase stop --no-backup) && return
  # Only the first: further down stand the names of projects elsewhere.
  local name
  name="$(sed -nE '/^project_id = "(.+)"$/{s//supabase_db_\1/p;q}' \
    "$root/packages/db/supabase/config.toml")"
  docker rm --force --volumes "$name"
  docker volume rm --force "$name"
}

has_rows=no
[ "${CI:-}" != true ] && ! [ -e "$work/rows-are-local" ] || has_rows=yes

remove_folder 2> /dev/null ||
  problem "the opened copy was not removed: is WORK the absolute path of its folder?"
[ "$has_rows" = no ] || remove_database > /dev/null 2>&1 ||
  problem "the local database with the restored rows is still there: remove it with docker"
exit "$red"

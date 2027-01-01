#!/usr/bin/env bash
# Looks at a running database set from outside the containers, as another program would.
#   live   after the migrations: the rules of live messages stand, every migration ran, rows are known
#   doors  each person at the door does its one task and is refused another; the parts get none
#   kept   the login that the journeys made is still there
# In: SET_KEYS, the file of keys/cli.ts; MIGRATIONS_DIR for a trial.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MIGRATIONS_DIR="${MIGRATIONS_DIR:-$here/../../../../packages/db/supabase/migrations}"
export PGHOST=127.0.0.1 PGPORT=54322 PGDATABASE=postgres PGCONNECT_TIMEOUT=10
errors="$(mktemp)"
trap 'rm -f "$errors"' EXIT

fail() {
  echo "::error::$1"
  exit 1
}

key() { sed -n "s/^$1=//p" "$SET_KEYS"; }

# as <user> <password> <arguments of psql>
as() {
  PGUSER="$1" PGPASSWORD="$2" psql -X -q -A -t -v ON_ERROR_STOP=1 -v VERBOSITY=sqlstate \
    "${@:3}" 2> "$errors"
}

ask() { as postgres "$(key SET_PASSWORD_POSTGRES)" -c "$1"; }

# holds <list> <names>: fails with the name that the list does not have
holds() {
  local name
  for name in "${@:2}"; do
    grep -qx "$name" <<< "$1" || fail "$name is missing: live messages would be silent"
  done
}

rows_known() {
  local code
  code="$(printf 'header = "apikey: %s"\n' "$(key SERVICE_ROLE_KEY)" |
    curl -s -o /dev/null -w '%{http_code}' -K - \
      'http://127.0.0.1:54321/rest/v1/channel_messages?select=id&limit=1' || true)"
  [ "$code" = 200 ]
}

wait_rows() {
  for _ in {1..15}; do
    rows_known && return 0
    sleep 1
  done
  return 1
}

check_live() {
  local ran
  # Only looked at: the install functions of the migrations would put back what is missing.
  holds "$(ask "select policyname from pg_policies where schemaname = 'realtime'")" \
    inbox_staff_read presence_watch presence_track hr_staff_read
  holds "$(ask "select tablename from pg_publication_tables where pubname = 'supabase_realtime'")" \
    channel_messages wa_calls
  ran="$(ask 'select version from supabase_migrations.schema_migrations' | sort)"
  [ "$ran" = "$(cd "$MIGRATIONS_DIR" && printf '%s\n' *.sql | sed 's/_.*//' | sort)" ] ||
    fail "the migrations that ran are not the ones of the folder"
  wait_rows || {
    echo "::notice::the rows part did not see the new tables by itself: told to read them again"
    ask "notify pgrst, 'reload schema'"
    wait_rows || fail "the rows part does not know the tables of the migrations"
  }
  echo "live messages can be sent, $(wc -l <<< "$ran") migrations ran, the rows part knows them"
}

does() {
  as "$1" "$2" "${@:4}" > /dev/null || fail "$1 cannot $3"
  echo "$1: can $3"
}

# refused <user> <password> <what it must not do> <the only right reason> <arguments of psql>
refused() {
  if as "$1" "$2" "${@:5}" > /dev/null; then fail "$1 can $3"; fi
  grep -qE "$4" "$errors" || fail "$1 was refused to $3 for another reason than the rule"
  echo "$1: is refused to $3"
}

RIGHT='ERROR: +42501'
RULE='pg_hba\.conf rejects connection'

check_doors() {
  local user password
  password="$(key SET_PASSWORD_POSTGRES)"
  does postgres "$password" 'make a table' -c 'begin; create table public.door (id int); rollback'
  refused postgres "$password" 'make a superuser' "$RIGHT" -c 'create role door superuser'
  # Writing is tried with the own brake of these two off: the rights alone must refuse it.
  for user in dump counts; do
    password="$(key "SET_PASSWORD_${user^^}")"
    does "set_$user" "$password" 'read rows' -c 'select 1 / count(*) from public.roles'
    refused "set_$user" "$password" 'write a row' "$RIGHT" -c 'set default_transaction_read_only = off' \
      -c "insert into public.settings (key, value) values ('door', 'true')"
  done
  refused set_counts "$password" 'read the logins' "$RIGHT" -c 'select count(*) from auth.users'
  password="$(key SET_PASSWORD_COPY)"
  does set_copy "$password" 'copy the server' -d 'dbname=postgres replication=true' -c IDENTIFY_SYSTEM
  refused set_copy "$password" 'open a table' "$RULE" -c 'select 1'
  refused supabase_admin "$(key SET_PASSWORD_ADMIN)" 'come in' "$RULE" -c 'select 1'
  refused supabase_auth_admin "$(key SET_PASSWORD_AUTH)" 'come in' "$RULE" -c 'select 1'
  refused supabase_storage_admin "$(key SET_PASSWORD_STORAGE)" 'come in' "$RULE" -c 'select 1'
  refused authenticator "$(key SET_PASSWORD_REST)" 'come in' "$RULE" -c 'select 1'
  refused postgres postgres 'come in with the usual password' 'password authentication failed' -c 'select 1'
}

check_kept() {
  [ "$(ask "select count(*) from auth.users where email = 'admin@e2e.local'")" = 1 ] ||
    fail "the login that the journeys made is gone"
  echo "the login that the journeys made is still there"
}

case "${1:-}" in
  live | doors | kept) "check_$1" ;;
  *) fail "check.sh live, doors or kept" ;;
esac

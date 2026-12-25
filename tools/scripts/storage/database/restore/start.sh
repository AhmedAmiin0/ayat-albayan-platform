#!/usr/bin/env bash
# Starts the local database at the very migrations of the copy, so that its rows fit the tables
# (docs/backups.md). In: WORK with the opened copy · CI=true, or ALLOW_MOVE=1 from a person who lets
# this script take newer migration files out of his checkout: they go to $WORK/aside and stay
# there, `git restore packages/db/supabase/migrations` brings them back.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"

# The sign-in server of the live project at least: the local one makes the tables the logins go to.
AUTH_VERSION=v2.200.0
export TARGET_URL="$LOCAL_URL"
plan="$WORK/plan"

may_change() { [ "${CI:-}" = true ] || [ "${ALLOW_MOVE:-}" = 1 ]; }

data_of() { from_copy --data-only -n "$1" -t schema_migrations; }

set_newer_aside() {
  mkdir -p "$plan" "$WORK/aside"
  data_of supabase_migrations > "$plan/applied.txt" ||
    fail "the list of migrations in the copy cannot be read ($(why))"
  (cd "$MIGRATIONS_DIR" && printf '%s\n' *.sql) > "$plan/files.txt"
  program plan/cli.ts "$plan" || exit 1
  local newer count
  mapfile -t newer < "$plan/aside.txt"
  count="${#newer[@]}"
  [ "$count" -gt 0 ] || return 0
  [ "$(grep -cxE '[0-9]+_[A-Za-z0-9_]+\.sql' "$plan/aside.txt")" = "$count" ] ||
    fail "the plan names something else than a migration file"
  may_change ||
    fail "$count migration files are newer than this copy: ALLOW_MOVE=1 lets me take them away"
  (cd "$MIGRATIONS_DIR" && mv -- "${newer[@]}" "$WORK/aside/")
  echo "$count newer migration files stand in $WORK/aside until clean.sh"
}

# In a clean state: its files are read by users inside the containers, and it connects by itself.
# It would tell its maker about each call: beside an opened copy nothing goes out.
supabase() (
  umask 022
  unset PGTZ PGCLIENTENCODING PGCONNECT_TIMEOUT
  cd "$root"
  export SUPABASE_TELEMETRY_DISABLED=1
  SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io pnpm --filter @ab/db exec supabase "$@" \
    >> "$errors" 2>&1
)

# The tool opens the port to every computer near this one, and the password is known to all. In a
# network of our own docker opens it to this computer only.
network=db-restore
make_network() {
  docker network inspect "$network" > /dev/null 2>&1 ||
    docker network create --opt com.docker.network.bridge.host_binding_ipv4=127.0.0.1 "$network" \
      > /dev/null 2>> "$errors"
}

start_once() { supabase db start --network-id "$network"; }

start_database() {
  local settings
  settings="$(dirname "$MIGRATIONS_DIR")/.temp"
  mkdir -p "$settings"
  printf '%s' "$AUTH_VERSION" > "$settings/gotrue-version"
  # The second try throws the local database away, so a person's own one gets only the first.
  make_network && { start_once || { may_change && supabase stop --no-backup && start_once; }; } ||
    fail "the local database does not start ($(why))"
}

# A database that ran before this script stands in another network.
check_reach() {
  local ports
  ports="$(docker ps --filter publish=54322 --format '{{.Ports}}' 2>> "$errors" || true)"
  only_here "$ports" || echo "::warning::other computers near this one may reach the local" \
    "database at port 54322: stay in a network that you trust until clean.sh has run"
}

# `db start` leaves a database that runs already as it is.
check_migrations() {
  (cd "$MIGRATIONS_DIR" && printf '%s\n' *.sql) | sed 's/_.*//' | sort > "$plan/wanted.txt"
  ask -c 'select version from supabase_migrations.schema_migrations' | sort > "$plan/local.txt" ||
    fail "the local database does not tell its migrations ($(why))"
  cmp -s "$plan/wanted.txt" "$plan/local.txt" ||
    fail "the local database has other migrations than the copy: supabase stop --no-backup first"
}

check_sign_in() {
  data_of auth | awk '/^\\\.$/ { on = 0 } on { print $1 } /^COPY .* FROM stdin;$/ { on = 1 }' \
    | sort > "$plan/auth-copy.txt" || fail "the copy does not tell its sign-in level ($(why))"
  ask -c 'select version from auth.schema_migrations' | sort > "$plan/auth-local.txt" ||
    fail "the local database does not tell its sign-in level ($(why))"
  [ -s "$plan/auth-copy.txt" ] || fail "the copy does not tell its sign-in level"
  [ -z "$(comm -23 "$plan/auth-copy.txt" "$plan/auth-local.txt")" ] ||
    fail "the sign-in tables are older than the copy: raise AUTH_VERSION in start.sh"
  # They hold every login of the copy, but a row under one column more has another print.
  local newer
  newer="$(comm -13 "$plan/auth-copy.txt" "$plan/auth-local.txt" | wc -l)"
  [ "$newer" = 0 ] || echo "::warning::the sign-in tables here are $newer steps newer than the" \
    "copy: compare.sh may tell «other columns» for a table of the schema auth"
}

set_newer_aside
start_database
check_reach
check_migrations
check_sign_in
echo "a local database stands at the migrations of the copy, sign-in tables fit"

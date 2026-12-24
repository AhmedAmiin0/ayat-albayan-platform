#!/usr/bin/env bash
# The steps that only db-restore-check.yml has: a source with invented rows, the three files of a
# night, what must be true after the start, the saved keys, the damages. No row here is real, so
# every program may say in its own words what went wrong.
# Usage: check.sh tests|source|rows|night|leave|target|names|papers|vault|damage. In: WORK and
# TARGET_URL, which must be the local one: a person has the address of a real database in it.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(cd "$here/../../../../../.." && pwd)"
export PG_BIN="${PG_BIN:-/usr/lib/postgresql/17/bin}"
migrations="${MIGRATIONS_DIR:-$root/packages/db/supabase/migrations}"
newer=20991231235959_invented_newer.sql

fail() { echo "::error::$1"; exit 1; }
ask() { "$PG_BIN/psql" -X -q -A -t -v ON_ERROR_STOP=1 --dbname="$TARGET_URL" "$@"; }
supabase() { (cd "$root" && pnpm --filter @ab/db exec supabase "$@"); }
saved_keys() {
  ask -c "select name, encode(sha256(convert_to(decrypted_secret, 'UTF8')), 'hex')
    from vault.decrypted_secrets order by name"
}

# The unit tests of every pull request run without age and skip what needs it: here it is
# installed, so a skipped one is red.
run_lock_tests() {
  local told files
  # Not in $WORK: the first script of a restore wants that folder empty.
  told="$(mktemp)"
  cd "$root/tools/scripts"
  mapfile -t files < <(grep -rlw NO_AGE --include='*.test.ts' storage/database | sort)
  [ "${#files[@]}" -gt 0 ] || fail "no test asks for the real age"
  node --test --test-reporter=tap "${files[@]}" > "$told" 2>&1 ||
    { sed 's/^/| /' "$told"; exit 1; }
  grep -qx '# skipped 0' "$told" ||
    { grep ' # SKIP' "$told" || true; fail "a test that needs the real age was skipped"; }
  echo "$(sed -n 's/^# tests //p' "$told") tests with the real age are green, none was skipped"
}

start_source() {
  supabase db start && return
  sudo ss -tanp | grep -E ':5432[0-9] ' || true
  supabase stop --no-backup
  supabase db start
}

fill_source() {
  ask -f "$here/invented-rows.sql" -f "$here/invented-import.sql" -f "$here/invented-keys.sql" \
    -f "$here/invented-reader.sql"
  [ "$(ask -f "$here/../sql/files-at-supabase.sql" | tail -n 1)" = 'in all|1' ] ||
    fail "files-at-supabase.sql does not find the one invented file"
}

# The scripts of the night itself, locked for an invented owner and for this run.
make_copy() {
  local night="$here/../../backup"
  saved_keys > "$WORK/keys-before.txt"
  OWNER_KEYS="$WORK/owner-keys.txt"
  { echo "# An invented owner"; age-keygen -pq 2> /dev/null | age-keygen -y; } > "$OWNER_KEYS"
  TEST_RECIPIENT="$(cat "$WORK/public/recipient.txt")"
  export OWNER_KEYS TEST_RECIPIENT DB_URL="$TARGET_URL" RUNNER_TEMP="$WORK"
  cd "$WORK"
  : > night.txt
  GITHUB_OUTPUT="$WORK/night.txt" PG_DUMP="$PG_BIN/pg_dump" bash "$night/dump.sh" ||
    { cat dump.err; exit 1; }
  NAME="$(sed -n 's/^name=//p' night.txt)"
  export NAME PSQL="$PG_BIN/psql"
  bash "$night/vault.sh" || { cat vault.err; exit 1; }
  bash "$night/vault-names.sh" || { cat names.err; exit 1; }
}

# A migration that came after the night: it stops the start unless it is set aside.
leave_source() {
  echo "do \$\$ begin raise exception 'this file is newer than the copy'; end \$\$;" \
    > "$migrations/$newer"
  supabase stop --no-backup
}

check_target() {
  [ -e "$WORK/aside/$newer" ] && [ ! -e "$migrations/$newer" ] ||
    fail "the newer migration was not set aside"
  # The last list of the sign-in server that start.sh asks for; the CLI alone brings an older one.
  local newest
  newest="$(ask -c 'select max(version) from auth.schema_migrations')"
  [[ ! "$newest" < 20261116120000 ]] || fail "AUTH_VERSION of start.sh had no effect: $newest"
  local ports
  ports="$(docker ps --filter publish=54322 --format '{{.Ports}}')"
  [[ "$ports" == *127.0.0.1:54322-* && "$ports" != *0.0.0.0:* && "$ports" != *::* ]] ||
    fail "another computer can reach this database: $ports"
  check_reader
  # The comparison is red for each right that the file for a new project does not bring back.
  ask -f "$here/closed-defaults.sql" -f "$here/../sql/new-project.sql"
}

# Its rights stand in the copy, the role itself does not.
check_reader() {
  local rights
  rights="$("$PG_BIN/pg_restore" -s -f - "$WORK/copy.dump" | grep -c ' TO invented_reader;$')" ||
    fail "the copy holds no right of the role that was made by hand"
  [ "$(ask -c "select count(*) from pg_roles where rolname = 'invented_reader'")" = 0 ] ||
    fail "the role that was made by hand should not be here"
  echo "the copy holds $rights rights of a role that is not here"
}

# The owner's file of the saved keys and the list for this run come from two questions.
check_names() {
  (cd "$WORK/vault" && sha256sum --check --quiet --strict ./*.sha256)
  age -d -i "$WORK/key.txt" "$WORK"/vault/*.vault.age > "$WORK/vault.json"
  diff <(jq -r '.[].name' "$WORK/vault.json" | sort) <(sort "$WORK/names.txt") ||
    fail "the names that were handed over are not those of the saved keys"
}

# After sending.sh: what a worker of the restored academy finds. A quiet report tells nobody.
check_papers() {
  [ "$(ask -c "select count(*) || '|' || count(*) filter (where r.paper_quiet)
    from public.work_items w join public.lesson_reports r on r.id::text = w.subject
    where w.kind = 'report.paper' and w.state = 'open'")" = '1|1' ] ||
    fail "the report that waited in the copy is lost, asked twice, or would tell its family again"
}

# Twice: the first makes the keys, the second meets them and must change nothing.
load_vault() {
  for _ in 1 2; do ask -f "$here/../sql/vault-load.sql" < "$WORK/vault.json"; done
  saved_keys > "$WORK/keys-after.txt"
  [ -s "$WORK/keys-before.txt" ] && diff "$WORK/keys-before.txt" "$WORK/keys-after.txt" ||
    fail "the saved keys are not the same as before"
}

damage() {
  cd "$root/tools/scripts"
  node storage/database/restore/testing/damage/cli.ts
}

LOCAL_URL='postgresql://postgres:postgres@127.0.0.1:54322/postgres'
[ "${1:-}" = tests ] || [ "${TARGET_URL:-}" = "$LOCAL_URL" ] ||
  fail "this step works only on the local database that start.sh makes"

case "${1:-}" in
  tests) run_lock_tests ;;
  source) start_source ;;
  rows) fill_source ;;
  night) make_copy ;;
  leave) leave_source ;;
  target) check_target ;;
  names) check_names ;;
  papers) check_papers ;;
  vault) load_vault ;;
  damage) damage ;;
  *) fail "check.sh has no such step" ;;
esac

#!/usr/bin/env bash
# db-backup.yml, step «Check the switch» (docs/backups.md): is everything set that a copy needs?
# In:  HAS_DB_URL HAS_MINIO HAS_SECOND HAS_WATCH, `true` when that secret or address is set: the
#      values themselves never come here; AGE_RECIPIENT; BACKUP_REQUIRED, which makes a gap red;
#      PLAN_ATTEMPT and RUN_ATTEMPT, the attempts of the run in which the plan and this job ran.
# Out: on, minio, second = true|false.
set -euo pipefail

is_set() { [ "${1:-}" = "true" ]; }

flag() { is_set "$2" && echo "$1=true" || echo "$1=false"; }

suggest_unless() { is_set "$1" || echo "::notice::$2 $where"; }

where="to the db-backup environment (docs/backups.md)"
needed="add the SUPABASE_DB_URL secret and the BACKUP_AGE_RECIPIENT variable $where"
on=true
{ is_set "${HAS_DB_URL:-}" && [ -n "${AGE_RECIPIENT:-}" ]; } || on=false

if [ "$on:${BACKUP_REQUIRED:-}" = "false:true" ]; then
  echo "::error::the copy is required (BACKUP_REQUIRED=true) but a setting is missing: $needed"
  exit 1
fi

# «Re-run failed jobs» does not ask the plan again. Days later its file is an old one, and the store
# that gets it would count as served with the newest.
if [ "${PLAN_ATTEMPT:-}" != "${RUN_ATTEMPT:-}" ]; then
  echo "::error::this run was started again with its old plan, so nothing was dumped or sent:" \
    "wait for the next start, or press Run workflow for a new copy (docs/backups.md)"
  exit 1
fi

{
  flag minio "${HAS_MINIO:-}"
  flag second "${HAS_SECOND:-}"
  echo "on=$on"
} >> "$GITHUB_OUTPUT"

if [ "$on" = "false" ]; then echo "::notice::db-backup is off: $needed"; exit 0; fi

suggest_unless "${HAS_MINIO:-}" "no copy to MinIO: add BACKUP_MINIO_URL, \
BACKUP_MINIO_ACCESS_KEY and BACKUP_MINIO_SECRET_KEY"
suggest_unless "${HAS_SECOND:-}" "no copy at a second company: add BACKUP_SECOND_URL, \
BACKUP_SECOND_BUCKET, BACKUP_SECOND_ACCESS_KEY and BACKUP_SECOND_SECRET_KEY"
suggest_unless "${HAS_WATCH:-}" "nobody outside watches the copy yet: add BACKUP_WATCH_URL"

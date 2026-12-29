#!/usr/bin/env bash
# db-backup.yml, step «Check the switch» (docs/backups.md): is everything set that a copy needs?
# In:  HAS_DB_URL HAS_MINIO HAS_SECOND HAS_WATCH, `true` when that secret or address is set: the
#      values themselves never come here; BACKUP_REQUIRED, which makes a gap red; PLAN_ATTEMPT
#      and RUN_ATTEMPT, the attempts of the run in which the plan and this job ran.
#      The owner's public keys come from owner-keys.txt.
# Out: on, minio, second = true|false.
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/../keys.sh"

is_set() { [ "${1:-}" = "true" ]; }

flag() { is_set "$2" && echo "$1=true" || echo "$1=false"; }

suggest_unless() { is_set "$1" || echo "::notice::$2 $where"; }

where="to the db-backup environment (docs/backups.md)"
file=tools/scripts/storage/database/owner-keys.txt
needed="add the SSH private key, VPS_HOST and SSH_KNOWN_HOSTS to the db-backup environment and the owner's public key to \
$file (docs/backups.md)"

kind_of() {
  case "${1^^}" in
    *AGE-SECRET-KEY-*) echo secret ;;
    "" | "#"*) echo comment ;;
    *) is_public_key "$1" && echo key || echo odd ;;
  esac
}

# age refuses the whole file for one bad line, and it runs only later. A line is named by its number
# and never shown: somebody can have put the secret half there.
declare -A lines=([secret]="" [comment]="" [key]="" [odd]="")
number=0
while IFS= read -r line || [ -n "$line" ]; do
  number=$((number + 1))
  lines[$(kind_of "${line%$'\r'}")]+=" $number"
done < <(cat -- "$OWNER_KEYS" 2> /dev/null)

for number in ${lines[secret]}; do
  echo "::error::line $number of $file is a SECRET key: remove it. Everybody can read this" \
    "repository, so the key is burnt: make a new pair (docs/backups.md)"
done
for number in ${lines[odd]}; do
  echo "::error::line $number of $file is no public key of the new kind: such a key begins with" \
    "age1pq1, has 1959 signs and stands alone on its line (docs/backups.md)"
done
[ -z "${lines[secret]}${lines[odd]}" ] || exit 1

on=true
{ is_set "${HAS_DB_URL:-}" && [ -n "${lines[key]}" ]; } || on=false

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

#!/usr/bin/env bash
# Waits for a file that another job of THIS run makes: «needs» would wait for that whole job, and
# the job with the database's address must not stay open for the time of a restore.
# In: PREFIX of the artifact's name · JOB that makes it · SINCE, the start of this attempt: a run
#     started again still lists the files of the attempt before, locked for a key that is gone ·
#     LIMIT in seconds (1800) · PAUSE between two looks (10) · GH_TOKEN that may read actions ·
#     REPO and RUN_ID (this run).
# Out: name, for actions/download-artifact.
set -euo pipefail

fail() { echo "::error::$1 (docs/backups.md)"; exit 1; }

[[ "${SINCE:-}" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z$ ]] ||
  fail "SINCE must be a time like 2026-12-20T02:00:00Z"
limit="${LIMIT:-1800}"
run="repos/${REPO:-$GITHUB_REPOSITORY}/actions/runs/${RUN_ID:-$GITHUB_RUN_ID}"

# An answer that does not come or is no JSON counts as «not yet»: the next look asks again.
ask() {
  local answer
  answer="$(gh api --method GET "$run/$1" -F per_page=100 2> /dev/null)" || return 0
  jq -r --arg job "$JOB" --arg prefix "$PREFIX" --arg since "$SINCE" "$2" 2> /dev/null \
    <<< "$answer" || true
}

job_state() { ask jobs 'last(.jobs[] | select(.name == $job)) | .status // empty'; }

newest() {
  ask artifacts '[.artifacts[] | select((.expired | not) and .created_at >= $since
    and (.name | startswith($prefix)))] | max_by(.created_at) | .name // empty'
}

until
  # The state first: a file made between the two questions is then still seen.
  state="$(job_state)"
  name="$(newest)"
  [ -n "$name" ]
do
  [ "$state" != completed ] || fail "the job «$JOB» has ended without a file $PREFIX*"
  [ "$SECONDS" -lt "$limit" ] || fail "no file $PREFIX* after $limit seconds"
  sleep "${PAUSE:-10}"
done

[[ "$name" =~ ^[A-Za-z0-9._-]+$ ]] || fail "the file $PREFIX* has an odd name"
echo "name=$name" >> "$GITHUB_OUTPUT"
echo "the file $name is there after $SECONDS seconds"

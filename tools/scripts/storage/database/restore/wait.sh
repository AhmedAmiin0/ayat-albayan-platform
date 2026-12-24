#!/usr/bin/env bash
# Waits for a file that another job of THIS run makes: «needs» would wait for that whole job, and
# the job with the database's address must not stay open for the time of a restore.
# In: NAME of the artifact · JOB that makes it · STEP of that job that uploads it · GH_TOKEN that
#     may read actions · SINCE, when this attempt of the run began (GitHub tells it) · LIMIT in
#     seconds (1800) · PAUSE between two looks (10) · REPO and RUN_ID (this run) ·
#     OFF, what it means when JOB ends green and left STEP out: a notice, green, no name. Without
#     OFF that is red · WHAT is missing then, in the words of the red line.
# Out: name, for actions/download-artifact.
set -euo pipefail

fail() { echo "::error::$1 (docs/backups.md)"; exit 1; }

is_time() { [[ "$1" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z$ ]]; }

since="${SINCE-}"
[ -z "${SINCE+given}" ] || is_time "$since" || fail "SINCE must be a time like 2026-12-20T02:00:00Z"
[[ "$NAME" =~ ^[A-Za-z0-9._-]+$ ]] || fail "the file to wait for has an odd name"
limit="${LIMIT:-1800}"
missing="${WHAT:+: $WHAT}"
run="repos/${REPO:-$GITHUB_REPOSITORY}/actions/runs/${RUN_ID:-$GITHUB_RUN_ID}"

# An answer that does not come or is no JSON is no answer, and no empty list: the next look asks
# again.
ask() {
  local answer
  answer="$(timeout 30 gh api --method GET "$1" -F per_page=100 2> /dev/null)" &&
    jq -r --arg job "$JOB" --arg step "$STEP" --arg name "$NAME" --arg began "${began-}" "$2" \
      2> /dev/null <<< "$answer"
}

knows_start() {
  is_time "$since" || since="$(ask "$run" .run_started_at)" || return 1
  is_time "$since"
}

readonly STATE='[.jobs[] | select(.name == $job)] | last // {} | [.status, .conclusion,
  ([.steps[]? | select(.name == $step) | .conclusion] | last), .started_at]
  | map(. // "none") | join(" ")'
# A job that ran before JOB can plant a file of that name or of a longer one. So a file counts only
# from the start of JOB on, and none counts beside a longer name.
readonly FILES='[.artifacts[] | select(.name | startswith($name))]
  | (map(select(.name != $name)) | length) as $others
  | map(select(.name == $name and (.expired | not) and .created_at >= $began)) | length
  | if $others > 0 then "odd" else . end'

# The job first: a file made between the two questions is then still seen.
look() {
  local state
  knows_start && state="$(ask "$run/jobs" "$STATE")" &&
    read -r status ended made began <<< "$state" && files="$(ask "$run/artifacts" "$FILES")"
}

# Only when the step is green the file is the one of JOB: a name that was taken fails the upload.
is_there() {
  [[ "$files" =~ ^[01]$ ]] || fail "another file begins with $NAME: nobody knows which is right"
  [ "$made $files" = "success 1" ]
}

says_off() {
  echo "::notice::$OFF (docs/backups.md)"
  exit 0
}

# «Re-run failed jobs» starts the waiting job alone. GitHub lists the green one again with its old
# start, and its file is locked for a key that is gone.
stop_if_earlier() {
  [[ "$made" != success || ! "$began" < "$since" ]] ||
    fail "the file $NAME is from an earlier attempt: press Run workflow for a new copy"
}

# GitHub's list can be a look behind: what a green step has uploaded is looked for again.
stop_if_ended() {
  [[ "$status" = completed && "$made" != success ]] || return 0
  [[ -z "${OFF:-}" || "$ended $made" != "success skipped" ]] || says_off
  fail "the job «$JOB» has ended without a file $NAME$missing"
}

while true; do
  if look; then
    stop_if_earlier
    ! is_there || break
    stop_if_ended
  fi
  [ "$SECONDS" -lt "$limit" ] || fail "no file $NAME after $limit seconds$missing"
  sleep "${PAUSE:-10}"
done

echo "name=$NAME" >> "$GITHUB_OUTPUT"
echo "the file $NAME is there after $SECONDS seconds"

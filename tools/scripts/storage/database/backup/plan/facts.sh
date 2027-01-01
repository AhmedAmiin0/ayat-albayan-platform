#!/usr/bin/env bash
# What cli.ts reads, from GitHub's own list of the workflow's runs.
# Usage: facts.sh <folder>, with REPO (owner/name) and a GH_TOKEN that may read actions; RUN_ID,
# the run that asks, and SINCE_DAYS are optional. Writes <folder>/runs.json and <folder>/jobs.json.
# A call that stays without an answer ends the step red: a history with a hole would look like a
# missing copy, and that costs a new dump.
set -euo pipefail

folder="${1:?the folder to write to}"
: "${REPO:?owner/name of the repository}"
days_ago() { date -u -d "$1 days ago" +%Y-%m-%dT%H:%M:%SZ; }
since="$(days_ago "${SINCE_DAYS:-9}")"
# GitHub lists a run by the day it was made, and lets it be started again for 30 days.
made_since="$(days_ago "$((${SINCE_DAYS:-9} + 31))")"
parts="$(mktemp -d)"
trap 'rm -rf "$parts"' EXIT

# ask <file> <gh api arguments…>: the last try's answer, never two halves.
ask() {
  local file="$1" pause
  shift
  for pause in 1 2 0; do
    if gh api --method GET "$@" > "$file"; then return 0; fi
    sleep "$pause"
  done
  echo "::error::GitHub did not give the last runs: no dump is made on a guess (docs/backups.md)"
  return 1
}

# Every attempt: a run that is started again would otherwise hide the copy it has made before.
jobs_of() {
  ask "$parts/jobs-$1.json" "repos/$REPO/actions/runs/$1/jobs" -f filter=all -F per_page=100 --jq \
    '.jobs[] | {run_id, name, conclusion, started_at,
      steps: [(.steps // [])[] | {name, conclusion, completed_at}]}'
}

# A pull request from a stranger's branch `develop` stands in the same list, with a workflow of the
# stranger's own: only what our repository started by plan or by hand may decide anything.
list_runs() {
  ask "$parts/runs.json" "repos/$REPO/actions/workflows/db-backup.yml/runs" --paginate \
    -f branch=develop -f "created=>=$made_since" -F per_page=100 --jq \
    '.workflow_runs[]
      | select(.event == "schedule" or .event == "workflow_dispatch")
      | select(.head_repository.full_name == env.REPO)
      | select((.run_started_at // .created_at) >= env.since)
      | {id, event, status, created_at}'
}

names_this_run() {
  jq -es --arg own "$RUN_ID" 'any(.[]; (.id | tostring) == $own)' "$parts/runs.json" > /dev/null
}

export since REPO
# GitHub may list a run that has just begun a little late, and cli.ts refuses a list without it.
for pause in 15 15 0; do
  list_runs || exit 1
  if [ -z "${RUN_ID:-}" ] || names_this_run; then break; fi
  sleep "$pause"
done

export -f ask jobs_of
export parts
jq '.id' "$parts/runs.json" | xargs -r -n 1 -P 8 bash -c 'jobs_of "$1"' _ || exit 1

mkdir -p "$folder"
jq -s '.' "$parts/runs.json" > "$folder/runs.json"
# In a later attempt GitHub repeats the jobs that were not run again.
find "$parts" -name 'jobs-*.json' -exec cat {} + |
  jq -s 'unique_by([.run_id, .name, .started_at])' > "$folder/jobs.json"
echo "read $(jq length "$folder/runs.json") runs with $(jq length "$folder/jobs.json") jobs"

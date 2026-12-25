#!/usr/bin/env bash
# The memory of each part of a running set, for the summary of a run.
#   watch   a sample of all parts every five seconds, into SAMPLES; runs beside the rest
#   tell    the table of the highest samples; red when a part was near its limit, killed or gone
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
: "${SAMPLES:?the file of the samples}"

watch() {
  local round
  for ((round = 0; round < ${ROUNDS:-300}; round++)); do
    # A part that comes or goes in this very moment makes docker fail: the next round sees it.
    docker stats --no-stream --format '{{.Name}} {{.MemUsage}}' >> "$SAMPLES" 2> /dev/null || :
    sleep 5
  done
}

tell() {
  local samples states
  local -a ids
  samples="$(realpath "$SAMPLES")"
  states="$samples.states"
  mapfile -t ids < <(docker ps -aq --filter label=com.docker.compose.project=ayat-database)
  docker inspect -f '{{.Name}} {{.State.Status}} {{.State.OOMKilled}} {{.RestartCount}}' "${ids[@]}" \
    > "$states"
  [ -n "$(find "$samples" -mmin -1)" ] || {
    echo "::error::the watch ended before the work did: its numbers prove nothing"
    exit 1
  }
  cd "$here/../../.."
  node --import tsx storage/database-set/memory/cli.ts "$samples" "$states"
}

case "${1:-}" in
  watch | tell) "$1" ;;
  *)
    echo "::error::memory.sh watch or tell"
    exit 1
    ;;
esac

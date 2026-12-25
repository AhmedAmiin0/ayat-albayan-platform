#!/usr/bin/env bash
# Asks every running part for its own version and holds it against versions.env: docker ignores the
# number beside a fingerprint, so a wrong pair would pass unseen. In: as start.sh.
# Postgres tells the first two of its four numbers; the last two are the provider's own.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"

# part, its name in versions.env, the question
QUESTIONS='db SET_POSTGRES postgres --version
auth SET_AUTH wget -qO- http://localhost:9999/health
rest SET_REST postgrest --version
realtime SET_REALTIME cat /app/releases/start_erl.data
storage SET_STORAGE wget -qO- http://storage:5000/version
gateway SET_GATEWAY envoy --version'

told() {
  local part="$1" wanted own
  wanted="$(number_of "$2")"
  [ "$part" != db ] || wanted="$(cut -d. -f1,2 <<< "$wanted")"
  own="$(compose exec -T "$part" "${@:3}" < /dev/null | last_number || true)"
  [ "$own" = "$wanted" ] ||
    stop_with "$part says it is ${own:-nothing}, but versions.env names $wanted"
  echo "$part $own"
}

while read -r -a question; do told "${question[@]}"; done <<< "$QUESTIONS"

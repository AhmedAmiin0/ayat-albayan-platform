#!/usr/bin/env bash
# Brings a running set to the numbers in versions.env: loads first, changes then, so a part is away
# for seconds. With the same numbers nothing changes. In: as start.sh.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"

wanted="$(number_of SET_POSTGRES | cut -d. -f1)"
has="$(compose exec -T db cat /var/lib/postgresql/data/PG_VERSION || true)"

[ -n "$has" ] || stop_with "no running set tells its Postgres: begin with start.sh"
[ "$has" = "$wanted" ] ||
  fail "the set has Postgres $has and versions.env names $wanted: that is a move, not an update"

compose pull --quiet > /dev/null || stop_with "an image cannot be loaded; nothing was changed"
loaded="$(docker run --rm --network none --entrypoint postgres "$(version_of SET_POSTGRES)" --version \
  2>> "$errors" | last_number || true)"
[ "${loaded%%.*}" = "$has" ] ||
  stop_with "the set has Postgres $has and the loaded image is ${loaded:-of no known version}: nothing was changed"
"$here/start.sh"

#!/bin/sh
# Rolling deploy of the staging API (docs/09 «Two API copies + one worker»). Run in /opt/ayat-albayan-staging:
#   sh roll.sh             build the image once, hand the jobs to a new ayat-worker (unless it is current), then roll
#                          ayat-pdf → ayat-api-a … ayat-api-d (each healthy before the next; ayat-lb keeps serving
#                          from the other copies), reload ayat-lb if its config changed; then ayat-taker, and ayat-queue
#                          before the worker, each only while its profile is on
#   sh roll.sh --env-only  no build: recreate the same way so every container reads the new .env
#   sh roll.sh --no-build  no build: the same roll, recreating only what compose sees changed (deploy-staging, when
#                          nothing the image depends on changed since the commit in .api.sha and the .env did not)
#   --stop-first           with any mode: the old worker stops before the new one starts, even when unchanged (a release
#                          that changes which jobs run or their dedup keys); without it a worker with the lease code hands
#                          over with no pause
# .api.sha: the commit the running image was built from (src/.release-sha, shipped by the workflow). Removed before
# anything changes, written again only after a good roll: a failed or interrupted one leaves it unknown (= build next).
# ROW_CHECK=no: without the row check below (rollback.sh: the way back is never refused).
# Touches only this compose project (ayat-albayan-staging): never another container, image, the host Caddy or /opt/wacrm.
set -eu
cd "$(dirname "$0")"
# Written only by a roll that replaced nothing (untouched, below); an older one must not speak for this roll.
rm -f .roll-untouched
PROJECT=ayat-albayan-staging
BUILD=yes RECREATE='' STOP_FIRST=no
ROW_CHECK=${ROW_CHECK:-yes}
for arg in "$@"; do
  case "$arg" in
    '') ;;
    --env-only) BUILD=no RECREATE=--force-recreate ;;
    --no-build) BUILD=no ;;
    --stop-first) STOP_FIRST=yes ;;
    *) echo "roll.sh: unknown mode $arg"; exit 2 ;;
  esac
done
dc() { docker compose -p "$PROJECT" "$@"; }
# The load balancer's image, as pinned in docker-compose.yml (compose.test.mjs keeps them equal).
LB_IMAGE=caddy:2.10.2-alpine

# This layout runs the jobs in ayat-worker only because the code reads APP_ROLE. Code from before the roles
# (a rollback to an older src) would run every job in every container: refuse it, build or --env-only alike.
[ -f src/apps/api/src/config/role/app-role.ts ] || {
  echo 'src predates APP_ROLE: restore docker-compose.yml.old (single container)'
  exit 1
}
rm -f .api.sha

# Waits for the service's Docker health check (up to ~3 minutes); $2: one container of it, while there are two.
healthy() {
  i=0
  while [ "$i" -lt 90 ]; do
    id=${2:-$(dc ps -q "$1" || true)}
    state=""
    [ -z "$id" ] || state=$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$id" || true)
    if [ "$state" = healthy ]; then echo "$1 healthy"; return 0; fi
    i=$((i + 1))
    sleep 2
  done
  echo "::error::$1 did not become healthy"
  dc logs --tail 80 "$1" || true
  return 1
}

# A failed `up` ends it here: behind `||` the shell goes on after an error, and the old container is healthy.
roll() {
  # shellcheck disable=SC2086
  dc up -d --no-deps $RECREATE "$1" || return 1
  healthy "$1"
}

# This project's containers of one service (any state).
ids() { docker ps -aq --filter "label=com.docker.compose.project=$PROJECT" --filter "label=com.docker.compose.service=$1"; }

# Is the service's profile on (COMPOSE_PROFILES in .env)? $SERVICES is read once, below.
enabled() { echo "$SERVICES" | grep -qx "$1"; }

# An optional service whose profile went off: compose itself would leave its container running.
drop_disabled() {
  if enabled "$1"; then return; fi
  for c in $(ids "$1"); do docker stop -t 30 "$c" >/dev/null && docker rm "$c" >/dev/null; done
}

# The worker's running containers: two only while one hands the jobs over to the next.
workers() { dc ps -q ayat-worker || true; }

# Runs code with the worker lease (apps/api/Dockerfile's label; docs/09 «Worker handover»).
leased() { [ "$(docker inspect -f '{{index .Config.Labels "ayat.worker-lease"}}' "$1" || true)" = 1 ]; }

# Nothing to replace, as compose would see it: the image built now, the compose definition it was created
# from, and no --env-only.
current() {
  [ -z "$RECREATE" ] || return 1
  [ "$(docker inspect -f '{{.Image}}' "$1")" = "$(docker image inspect -f '{{.Id}}' ayat-api:staging)" ] || return 1
  hash=$(docker inspect -f '{{index .Config.Labels "com.docker.compose.config-hash"}}' "$1")
  [ "$hash" = "$(dc config --hash ayat-worker | cut -d' ' -f2)" ]
}

# A worker without the lease looks healthy and runs no job (a migration not applied, no database): ask the
# container's own /health, the way its health check does, up to ~1 minute for `lease: held`, or fail the roll
# (the rollback follows).
LEASE_HELD="fetch('http://127.0.0.1:3000/health').then(r=>r.json()).then(b=>process.exit(b.lease==='held'?0:1)).catch(()=>process.exit(1))"
holds_lease() {
  i=0
  while [ "$i" -lt 30 ]; do
    if docker exec "$1" node -e "$LEASE_HELD" >/dev/null 2>&1; then echo 'ayat-worker holds the lease'; return 0; fi
    i=$((i + 1))
    sleep 2
  done
  echo '::error::ayat-worker never took the worker lease: no background job runs'
  docker logs --tail 80 "$1" || true
  return 1
}

# No pause in the jobs: the new worker starts beside the old one and waits for the lease; the old one stops (its
# timers stop, its runs in flight end, then it lets go) and the new one takes it within ~2 s. Compose keeps one
# ayat-worker (the new container), still reached by that name. A new one never healthy is removed: the old one
# keeps the jobs and the roll fails.
handover() {
  dc up -d --no-deps --no-recreate --scale ayat-worker=2 ayat-worker
  new=$(workers | grep -vx "$1" || true)
  [ -n "$new" ] || { echo '::error::no second ayat-worker started'; return 1; }
  healthy ayat-worker "$new" || { docker stop -t 30 "$new" >/dev/null; docker rm "$new" >/dev/null; return 1; }
  docker stop -t 30 "$1" >/dev/null || { echo '::error::the old ayat-worker did not stop'; return 1; }
  docker rm "$1" >/dev/null
  holds_lease "$new"
}

# The one job runner. Left alone when exactly one runs and it is current (unless --stop-first); a handover
# when it has the lease code; otherwise (the first deploy with the lease, --stop-first, none or two running)
# every running worker stops before the new one starts, so code without the lease never runs jobs beside it.
worker() {
  old=$(workers)
  one=no
  [ "$(echo "$old" | grep -c .)" != 1 ] || one=yes
  if [ "$one" = yes ] && [ "$STOP_FIRST" = no ] && current "$old"; then
    echo 'ayat-worker unchanged'
    return
  fi
  if [ "$one" = yes ] && [ "$STOP_FIRST" = no ] && leased "$old"; then
    handover "$old"
    return
  fi
  for c in $old; do docker stop -t 30 "$c" >/dev/null; done
  roll ayat-worker
  holds_lease "$(workers)"
}

# Is lb/Caddyfile valid? Always in a throwaway container of the same image, never inside the running LB: a second
# Caddy in its 64 MB limit could get the LB itself OOM-killed (and restarted on the unchecked file).
lb_valid() {
  docker run --rm --network none -v "$PWD/lb:/etc/caddy:ro" "$LB_IMAGE" caddy validate --config /etc/caddy/Caddyfile
}

# A changed Caddyfile is validated first, then reloaded in place (no restart). Invalid, or refused by the
# reload: the roll fails (the rollback follows) and the running LB keeps its config and .lb.sha256 its sum.
# Never forced in by recreating the LB (3110 would go down on a config Caddy refused).
lb() {
  sum=$(sha256sum lb/Caddyfile | cut -d' ' -f1)
  if [ "$sum" != "$(cat .lb.sha256 2>/dev/null || true)" ]; then
    lb_valid || { echo '::error::lb/Caddyfile is invalid: ayat-lb keeps its config'; return 1; }
    if [ -n "$(dc ps -q ayat-lb)" ]; then
      # From here the running config may be the new one: no stored sum until the roll is done, so a rollback's
      # roll.sh always reloads the file it restores.
      rm -f .lb.sha256
      dc exec -T ayat-lb caddy reload --config /etc/caddy/Caddyfile || {
        echo '::error::caddy reload refused lb/Caddyfile: ayat-lb keeps its config'
        return 1
      }
    fi
  fi
  # Creates it when missing; recreates it only when its compose definition changed (image tag, port).
  dc up -d --no-deps ayat-lb
  echo "$sum" > .lb.sha256
  curl -fsS --retry 15 --retry-delay 2 --retry-all-errors http://127.0.0.1:3110/health
  echo
}

# One row with the settings the containers will get (compose reads .env for it as for them), in a container of its
# own: a wrong key or address stops here, while the running version still serves. Three tries: a short outage.
row_check() {
  [ "$ROW_CHECK" != no ] || return 0
  for try in 1 2 3; do
    [ "$try" = 1 ] || sleep 5
    ! dc run --rm --no-deps -T ayat-worker node dist/scripts/row-check.js < /dev/null || return 0
  done
  return 1
}

# The running image keeps a name of its own while a build takes ayat-api:staging: Docker's containerd image store no
# longer finds an image by its id once no name holds it. After a refusal that could not put the name back
# (.image-refused), ayat-api:staging names the refused image: ayat-api:before stays the older one.
KEPT=no
keep_image() {
  if [ -f .image-refused ] || docker tag ayat-api:staging ayat-api:before; then KEPT=yes; fi
}
name_back() {
  if [ "$KEPT" = yes ] && docker tag ayat-api:before ayat-api:staging; then
    rm -f .image-refused
    return
  fi
  touch .image-refused
  echo '::warning::ayat-api:staging still names the refused image: --env-only and --no-build refuse until a good build'
}

# Ends a roll before its first change. The mark holds the shell that started this script: rollback.sh, started by the
# same shell, then only puts the files back. With ROW_CHECK=no a failed roll may have come before (rollback.sh).
untouched() {
  if [ "$ROW_CHECK" = no ]; then
    echo "::error::$1: containers of two versions may be running (docs/09 «Roll back»)"
    exit 1
  fi
  echo "::error::$1: nothing was replaced, the running version keeps serving"
  echo "$PPID" > .roll-untouched
  [ "$BUILD" = no ] || name_back
  exit 1
}

if [ "$BUILD" = yes ]; then
  [ "$ROW_CHECK" = no ] || keep_image
  dc build ayat-worker || untouched 'the image did not build'
elif [ -f .image-refused ]; then
  untouched 'ayat-api:staging names a refused image, deploy with a build'
fi
row_check || untouched 'the settings cannot read one row'
# Read once, and not at all is a failed roll: an answer missing later would read as «switched off».
SERVICES=$(dc config --services) || untouched 'the services cannot be read'
# The shared cache first (docs/09 «Shared cache»): every copy and the worker find it as they start.
dc up -d --no-deps ayat-redis
# Heavy work's own two (docs/09 «Heavy work») never gate a deploy: without them ayat-worker does it all from the table.
if enabled ayat-queue; then
  dc up -d --no-deps --wait --wait-timeout 30 ayat-queue || echo '::warning::ayat-queue did not start: heavy work goes on from the table'
fi
# The taker runs jobs too. With a new .env (--env-only) it goes before the worker as well: one that has not read
# WORK_OFF yet would print beside the worker's old timer.
if [ "$STOP_FIRST" = yes ] || [ -n "$RECREATE" ]; then
  for c in $(ids ayat-taker); do
    docker stop -t 30 "$c" >/dev/null || echo '::warning::the old ayat-taker did not stop: it goes on until its own roll'
  done
fi

legacy=$(ids ayat-api)
if [ -n "$legacy" ]; then
  # Once, from the single ayat-api container (every job + 3110): the LB image first (pulled while the old
  # container still serves), the copies (no host port, no jobs), then 3110 goes to the LB (a second or two:
  # only the port changes hands after the stop), then the worker, so the old process and the worker never
  # run jobs side by side.
  dc pull ayat-lb
  # Before anything stops: a Caddyfile Caddy refuses must never cost the old container its port.
  lb_valid || { echo '::error::lb/Caddyfile is invalid: the single container keeps 3110'; exit 1; }
  roll ayat-pdf || echo '::warning::ayat-pdf not healthy: chat PDF previews answer pdf_unavailable'
  roll ayat-api-a
  roll ayat-api-b
  roll ayat-api-c
  roll ayat-api-d
  # shellcheck disable=SC2086
  docker stop -t 30 $legacy >/dev/null && docker rm $legacy >/dev/null
  lb
  worker
else
  worker
  # The PDF sandbox before the copies that ask it (docs/09 «PDF sandbox»); while it restarts they answer 503
  # pdf_unavailable and the apps ask again. One that never gets healthy only warns: previews never gate a deploy.
  roll ayat-pdf || echo '::warning::ayat-pdf not healthy: chat PDF previews answer pdf_unavailable'
  roll ayat-api-a
  roll ayat-api-b
  roll ayat-api-c
  roll ayat-api-d
  lb
fi

if enabled ayat-taker; then
  roll ayat-taker || echo '::warning::ayat-taker not healthy: ayat-worker does the heavy work alone'
fi
for s in ayat-taker ayat-queue; do
  drop_disabled "$s" || echo "::warning::$s is off in .env and could not be stopped"
done

# Anything left from an older layout of THIS project; old images of THIS project only. By name, without heavy
# work's own two: one of them that cannot be created has had its warning and must not fail a release that is live.
# shellcheck disable=SC2046
dc up -d --no-recreate --remove-orphans $(echo "$SERVICES" | grep -vx -e ayat-queue -e ayat-taker)
docker image rm ayat-api:before >/dev/null 2>&1 || true
rm -f .image-refused
docker image prune -f --filter "label=com.docker.compose.project=$PROJECT" >/dev/null
[ ! -f src/.release-sha ] || cp src/.release-sha .api.sha
echo "staging rolled: $(dc ps --format '{{.Service}}={{.Status}}' | tr '\n' ' ')"

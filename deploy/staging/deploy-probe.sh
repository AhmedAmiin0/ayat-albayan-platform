#!/bin/sh
# Counts the requests that fail while deploy-staging rolls the API and swaps the web apps (docs/09
# «Deploy probe»). It only reports: it never fails a deploy.
#   sh deploy-probe.sh start [origin...]  in the background, about every 250 ms: GET the load
#                                          balancer's /health and /i18n/ar/overrides (public), and
#                                          for each origin the host Caddy's index.html and one asset
#   sh deploy-probe.sh stop               ends it; prints each target's requests and failures,
#                                          then «probe: total=<n> failed=<n>»
# A target that fails at the start (a host this server cannot reach) is left out rather than
# counted as failing all run long. The loop ends by itself after PROBE_MAX_SECONDS (45 min), since a
# cancelled job never runs «stop», and a new «start» ends an older loop.
set -eu
cd "$(dirname "$0")"
D=.probe
LB=http://127.0.0.1:3110

# get <url> [pin]: the HTTP code, 000 when nothing answered in 2 s. pin (host:443:127.0.0.1) sends
# the request to the host Caddy on this server instead of the public route to it.
get() { curl -s -o /dev/null -w '%{http_code}' --max-time 2 ${2:+--resolve "$2"} "$1" || true; }

watch() {
  code=$(get "$1" "${2:-}")
  case $code in
    2??) echo "$1 ${2:-}" >> $D/targets ;;
    *) echo "probe: ${1#*://} answered $code at the start: left out" ;;
  esac
}

start() {
  rm -rf $D
  mkdir $D
  echo $$ > $D/token
  : > $D/targets
  : > $D/log
  watch $LB/health
  watch $LB/i18n/ar/overrides
  for origin in "$@"; do
    host=${origin#*://}
    host=${host%%/*}
    pin=$host:443:127.0.0.1
    watch "https://$host/" "$pin"
    asset=$(curl -s --max-time 5 --resolve "$pin" "https://$host/" | grep -o '/assets/[^"]*\.js' |
      head -n 1)
    [ -z "$asset" ] || watch "https://$host$asset" "$pin"
  done
  nohup sh "$PWD/${0##*/}" run "$$" > $D/out 2>&1 < /dev/null &
  echo $! > $D/pid
  echo "probe: watching $(sed 's|^[a-z]*://||; s| .*||' $D/targets | tr '\n' ' ')"
}

# going <token> <end>: no stop asked, no newer start, the deadline not reached.
going() {
  [ "$(cat $D/token 2> /dev/null)" = "$1" ] && [ ! -e $D/stop ] && [ "$(date +%s)" -lt "$2" ]
}

run() {
  end=$(($(date +%s) + ${PROBE_MAX_SECONDS:-2700}))
  while going "$1" "$end"; do
    while read -r url pin; do
      echo "$(date +%T) ${url#*://} $(get "$url" "$pin")" >> $D/log
    done < $D/targets
    # A fraction of a second: GNU sleep (the VPS) takes one, POSIX only promises whole seconds.
    sleep 0.25
  done
}

totals() {
  awk '
    { n[$2]++ }
    $3 !~ /^2/ { bad[$2]++; last[$2] = $1; if (!($2 in first)) first[$2] = $1 }
    END {
      for (t in n) {
        line = sprintf("probe: %s %d requests, %d failed", t, n[t], bad[t])
        if (bad[t]) line = line sprintf(" (%s to %s)", first[t], last[t])
        print line
        all += n[t]
        failed += bad[t]
      }
      printf "probe: total=%d failed=%d\n", all, failed
    }' "$@"
}

stop() {
  [ -f $D/pid ] || { echo 'probe: not running'; totals /dev/null; return 0; }
  touch $D/stop
  # Waits for the loop's last pass; never kills: an ended loop's pid may be another process by now.
  pid=$(cat $D/pid)
  i=0
  while [ $i -lt 60 ] && kill -0 "$pid" 2> /dev/null; do
    sleep 0.25
    i=$((i + 1))
  done
  totals $D/log
}

case ${1:-} in
  start) shift && start "$@" ;;
  run) run "$2" ;;
  stop) stop ;;
  *) echo 'usage: sh deploy-probe.sh start [origin...] | stop' && exit 2 ;;
esac

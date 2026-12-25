#!/bin/sh
# Fills the keys into the rules of the gateway and starts it. The files keep no door unless
# SET_FILES_DOOR says «open».
set -eu

folder="${GATEWAY_FOLDER:-/etc/envoy/set}"
rules="${GATEWAY_RULES:-/tmp/lds.yaml}"

: "${ANON_KEY:?}" "${SERVICE_ROLE_KEY:?}"

files_door() {
  [ "${SET_FILES_DOOR:-shut}" = open ] && cat || sed '/# files: begin/,/# files: end/d'
}

umask 077
# The keys go in through a pipe: as words of sed every user of the machine could read them.
sed -f - "$folder/lds.template.yaml" << END | files_door > "$rules"
s|\${ANON_KEY}|$ANON_KEY|g
s|\${SERVICE_ROLE_KEY}|$SERVICE_ROLE_KEY|g
s|\${ANON_KEY_ASYMMETRIC}|${ANON_KEY_ASYMMETRIC:-}|g
s|\${SERVICE_ROLE_KEY_ASYMMETRIC}|${SERVICE_ROLE_KEY_ASYMMETRIC:-}|g
END

exec envoy -c "$folder/envoy.yaml" "$@"

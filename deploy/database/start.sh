#!/usr/bin/env bash
# Starts the set and waits until live messages can go through it, too.
# In: SET_KEYS, SET_DATA · SET_FILES_DOOR=open for a way to the files · SET_DOOR_ADDRESS,
# SET_DATABASE_PORT and SET_API_PORT for another door than 127.0.0.1, 54322 and 54321.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"

# The folder outside hides what the image has in its own. The root key of the vault is made there
# at the first start: the image has none, so no later copy can replace it.
fill_config() {
  mkdir -p -m 700 "$SET_DATA"
  mkdir -p "$SET_DATA/postgres" "$SET_DATA/postgres-config" "$SET_DATA/files"
  docker run --rm --network none --entrypoint sh -v "$SET_DATA/postgres-config:/to" \
    "$(version_of SET_POSTGRES)" \
    -c 'cp -a /etc/postgresql-custom/. /to/ && chown -R postgres:postgres /to' \
    > /dev/null 2>> "$errors" || stop_with "the settings of the Postgres image cannot be copied"
}

live_table() {
  compose exec -T db psql -h /var/run/postgresql -U supabase_admin -d postgres -XAtq \
    -c "select to_regclass('realtime.messages') is not null"
}

# A migration that installs live messages gives only a notice when this table is missing.
wait_live() {
  for _ in {1..45}; do
    [ "$(live_table || true)" != t ] || return 0
    sleep 2
  done
  stop_with "the live part is up, but its table realtime.messages never came: migrations now would leave live messages out"
}

fill_config
compose up -d --wait --wait-timeout 300 > /dev/null || stop_with "not every part became healthy"
wait_live
echo "the database set is up, live messages included"

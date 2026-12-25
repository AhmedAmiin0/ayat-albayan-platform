#!/usr/bin/env bash
# Takes the containers and their network away. The folder of the data stays as it is.
set -euo pipefail

# Away from compose.yml: with the file in reach docker would ask for every key.
cd /
unset COMPOSE_PROJECT_NAME COMPOSE_FILE COMPOSE_PROFILES COMPOSE_REMOVE_ORPHANS
docker compose -p ayat-database down --timeout 60

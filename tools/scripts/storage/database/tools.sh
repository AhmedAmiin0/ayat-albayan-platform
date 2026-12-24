#!/usr/bin/env bash
# Installs the PostgreSQL programs, age and jq (docs/backups.md). The version is the one of the live
# database: an older pg_dump refuses it, an older pg_restore cannot read the copy.
# In: PG_MAJOR (17). Out, for the later steps of the job: PG_BIN, PG_DUMP, PSQL.
set -euo pipefail

major="${PG_MAJOR:-17}"
[[ "$major" =~ ^[0-9]{2}$ ]] || { echo "::error::PG_MAJOR must be a number like 17"; exit 1; }
bin="${PG_BIN:-/usr/lib/postgresql/$major/bin}"
key=/usr/share/postgresql-common/pgdg/apt.postgresql.org.asc

sudo install -d "$(dirname "$key")"
sudo curl -fsSL --retry 3 --retry-all-errors -o "$key" https://www.postgresql.org/media/keys/ACCC4CF8.asc
echo "deb [signed-by=$key] https://apt.postgresql.org/pub/repos/apt noble-pgdg main" |
  sudo tee /etc/apt/sources.list.d/pgdg.list > /dev/null
# Without these programs a night has no copy: a short fault of the package server is waited out.
sudo apt-get -o Acquire::Retries=3 update -qq
sudo apt-get -o Acquire::Retries=3 install -y -qq "postgresql-client-$major" age jq > /dev/null

"$bin/pg_dump" --version
age --version
printf '%s\n' "PG_BIN=$bin" "PG_DUMP=$bin/pg_dump" "PSQL=$bin/psql" >> "${GITHUB_ENV:-/dev/null}"

#!/usr/bin/env bash
# Installs the PostgreSQL programs, age and jq (docs/backups.md). The version is the one of the live
# database: an older pg_dump refuses it, an older pg_restore cannot read the copy.
# age comes from its own release, because the package of Ubuntu 24.04 does not know the kind of key
# that locks the copies. For another version take both sums anew, and only from files whose signed
# proof is right: SIGSUM.md in the repository of age says how to look.
# In: PG_MAJOR (17). Out, for the later steps of the job: PG_BIN, PG_DUMP, PSQL.
set -euo pipefail

fail() { echo "::error::$1 (docs/backups.md)"; exit 1; }

readonly AGE=v1.4.0
declare -A releases=(
  [x86_64]="amd64 63d2f666efd5456eff86c956449ecb322f2b6eb6c5a5af4714ebb318650867cd"
  [aarch64]="arm64 2d6f8a8c3eb30f365103993601a71fce71e57eeccf6a4c43c42192f899eab436"
)

major="${PG_MAJOR:-17}"
[[ "$major" =~ ^[0-9]{2}$ ]] || { echo "::error::PG_MAJOR must be a number like 17"; exit 1; }
machine="$(uname -m)"
read -r arch sum <<< "${releases[$machine]:-}"
[ -n "${sum:-}" ] || fail "there is no pinned age for a computer of the kind $machine"
bin="${PG_BIN:-/usr/lib/postgresql/$major/bin}"
key=/usr/share/postgresql-common/pgdg/apt.postgresql.org.asc

sudo install -d "$(dirname "$key")"
sudo curl -fsSL --retry 3 --retry-all-errors -o "$key" https://www.postgresql.org/media/keys/ACCC4CF8.asc
echo "deb [signed-by=$key] https://apt.postgresql.org/pub/repos/apt noble-pgdg main" |
  sudo tee /etc/apt/sources.list.d/pgdg.list > /dev/null
# Without these programs a night has no copy: a short fault of the package server is waited out.
sudo apt-get -o Acquire::Retries=3 update -qq
sudo apt-get -o Acquire::Retries=3 install -y -qq "postgresql-client-$major" jq > /dev/null

# A slow line at home may take its time; one that stands still is given up and tried again.
folder="$(mktemp -d)"
trap 'rm -rf "$folder"' EXIT
curl -fsSL --retry 3 --retry-all-errors --connect-timeout 20 --speed-time 20 --speed-limit 10000 \
  -o "$folder/age.tar.gz" \
  "https://github.com/FiloSottile/age/releases/download/$AGE/age-$AGE-linux-$arch.tar.gz" ||
  fail "age could not be fetched"
echo "$sum  $folder/age.tar.gz" | sha256sum --check --status ||
  fail "the age that came is not the pinned one, so nothing of it was installed"
tar -xzf "$folder/age.tar.gz" -C "$folder" --no-same-owner age/age age/age-keygen
sudo install -m 755 "$folder/age/age" "$folder/age/age-keygen" /usr/local/bin

for program in age age-keygen; do
  [ "$("$program" --version)" = "$AGE" ] ||
    fail "another $program is found before the one in /usr/local/bin: remove it"
done
"$bin/pg_dump" --version
echo "age $AGE"
printf '%s\n' "PG_BIN=$bin" "PG_DUMP=$bin/pg_dump" "PSQL=$bin/psql" >> "${GITHUB_ENV:-/dev/null}"

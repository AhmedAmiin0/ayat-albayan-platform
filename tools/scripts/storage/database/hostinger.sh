#!/usr/bin/env bash
# Forward only on this disposable runner. The VPS socket accepts the SSH user's peer
# identity. No database password, service key or public PostgreSQL port is needed.
set -euo pipefail
umask 077
case "$1" in postgres|counts_reader) role=$1 ;; *) exit 64 ;; esac
: "${SSH_PRIVATE_KEY:?missing VPS SSH key}" "${SSH_KNOWN_HOSTS:?missing pinned SSH host}"
: "${SSH_HOST:?missing VPS_HOST}" "${SSH_USER:?missing VPS_USER}"
dir=$(mktemp -d "$RUNNER_TEMP/hostinger.XXXXXX")
trap 'rm -f "$dir/key" "$dir/known_hosts"; rmdir "$dir"' EXIT
printf '%s\n' "$SSH_PRIVATE_KEY" | tr -d '\r' > "$dir/key"
printf '%s\n' "$SSH_KNOWN_HOSTS" | tr -d '\r' > "$dir/known_hosts"
unset SSH_PRIVATE_KEY SSH_KNOWN_HOSTS
socket=/opt/hosted-databases/run/academy/.s.PGSQL.5432
ssh -fNT -o BatchMode=yes -o ExitOnForwardFailure=yes -o IdentitiesOnly=yes \
  -o StrictHostKeyChecking=yes -o UserKnownHostsFile="$dir/known_hosts" \
  -o ConnectTimeout=15 -o ServerAliveInterval=20 -o ServerAliveCountMax=3 \
  -i "$dir/key" -L "127.0.0.1:15432:$socket" "$SSH_USER@$SSH_HOST"
url="postgresql://$role@127.0.0.1:15432/postgres?sslmode=disable"
# Avoid printing any row or connection detail while checking the target before use.
check="select current_user where to_regclass('public.students') is not null"
test "$(PGCONNECT_TIMEOUT=10 "${PSQL:-psql}" -XAtw "$url" -c "$check")" = "$role" ||
  { echo "::error::Hostinger academy database check failed"; exit 1; }
echo "HOSTINGER_DB_URL=$url" >> "$GITHUB_ENV"

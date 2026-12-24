#!/usr/bin/env bash
# What the restore needs from npm (docs/backups.md): zod, and the Supabase program that
# pnpm-lock.yaml pins. Nothing else, and no install script of any package: the opened copy and its
# key stand on this machine. The Supabase program comes without pnpm, because @ab/db would bring
# some 500 packages for lint and types with it.
# In: CHECKOUT, for a trial that must not touch this one.
set -euo pipefail

fail() { echo "::error::$1 (docs/backups.md)"; exit 1; }

cd "${CHECKOUT:-$(dirname "${BASH_SOURCE[0]}")/../../../../..}"
modules=packages/db/node_modules
declare -A names=([x86_64]=x64 [aarch64]=arm64 [arm64]=arm64)
arch="${names[$(uname -m)]:-none}"

pnpm i --frozen-lockfile --ignore-scripts --prod --filter @ab/scripts ||
  fail "zod could not be installed"

# «version print», from the two lines of this computer's program.
pinned="$(sed -nE "/^  '@supabase\/cli-linux-$arch@([0-9.]+)':\$/{
  s//\1/;N;s/\n.*integrity: sha512-([A-Za-z0-9+\/=]+)\}.*/ \1/p;q}" pnpm-lock.yaml)"
read -r version print <<< "$pinned"
[ -n "${print:-}" ] || fail "pnpm-lock.yaml names no Supabase program for this computer"
if [ "$("$modules/.bin/supabase" --version 2> /dev/null)" = "$version" ]; then
  echo "$version"; exit 0
fi

archive="$(mktemp)"
trap 'rm -f "$archive"' EXIT
curl -fsSL --retry 3 --max-time 120 \
  "https://registry.npmjs.org/@supabase/cli-linux-$arch/-/cli-linux-$arch-$version.tgz" \
  -o "$archive" || fail "the Supabase program could not be fetched"
[ "$(openssl dgst -sha512 -binary "$archive" | base64 -w0)" = "$print" ] ||
  fail "the Supabase program that came is not the one of pnpm-lock.yaml"

mkdir -p "$modules/.bin" "$modules/.supabase"
tar -xzf "$archive" -C "$modules/.supabase" --strip-components=1
ln -sf ../.supabase/bin/supabase "$modules/.bin/supabase"
"$modules/.bin/supabase" --version

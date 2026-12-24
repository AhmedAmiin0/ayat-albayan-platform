#!/usr/bin/env bash
# Do the keys the restored rows count on stand in the copy of the Vault (docs/backups.md)? The rows
# are asked, never a value: only the names of the keys come here.
# In: TARGET_URL with the restored rows, before sending-off.sql changes the settings · NAMES, a
#     file with the names in the copy of the Vault, one a line · WORK.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"

[ -s "${NAMES:-}" ] || fail "there is no list of the names in the copy of the Vault"
answer="$WORK/needs.txt"
ask -f "$here/sql/vault-need.sql" < "$NAMES" > "$answer" ||
  fail "the restored rows cannot be asked which keys they need ($(why))"
odd="$(grep -cvE '^(red|warn)\|[^|]+\|[^|]+$' "$answer" || true)"
[ "$odd" = 0 ] || fail "$odd lines of the answer about the keys cannot be read"

# The id of a number or of an app tells which one it is; the public log needs only the kind.
sed -nE 's/^red\|//; T; s/:[0-9a-f-]{36}:/:<id>:/g; s/^(.*)\|(.*)$/missing: \1 (\2)/p' "$answer"
missing="$(grep -c '^red|' "$answer" || true)"
unsure="$(grep -c '^warn|' "$answer" || true)"
[ "$unsure" = 0 ] ||
  echo "::warning::$unsure keys are not in the copy of the Vault; the server's .env may hold them"
[ "$missing" = 0 ] ||
  fail "$missing keys that the restored rows need are missing in the copy of the Vault"
echo "every key that the restored rows need stands in the copy of the Vault"

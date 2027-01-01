#!/usr/bin/env bash
# db-backup.yml, steps «Copy to MinIO» and «Copy to the second company» (docs/backups.md): sends
# every file of backup/ and vault/ to one store that speaks S3. Each store has its own step, so one
# that is down never costs the others their file. The key may only add under nightly/, so nothing
# here may ask a store what it holds.
# In: STORE (its name in the messages) STORE_SETTINGS (how the names of its settings begin)
#     STORE_URL STORE_BUCKET STORE_REGION (may be empty) AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY.
set -euo pipefail
shopt -s nullglob

errors="$RUNNER_TEMP/aws.err"

fail() { echo "::error::$1 (docs/backups.md)"; exit 1; }

# The message of aws can carry the address, and the address can name the account: only the code of
# a refusal is shown. Without one the store did not answer.
reason() {
  local code
  code="$(sed -nE '/.*An error occurred \(([A-Za-z0-9]{1,40})\).*/{s//\1/p;q}' "$errors")"
  echo "${code:-no answer}"
}

declare -A given=(
  [URL]="${STORE_URL:-}" [BUCKET]="${STORE_BUCKET:-}"
  [ACCESS_KEY]="${AWS_ACCESS_KEY_ID:-}" [SECRET_KEY]="${AWS_SECRET_ACCESS_KEY:-}"
)
missing=""
for name in URL BUCKET ACCESS_KEY SECRET_KEY; do
  [ -n "${given[$name]}" ] || missing+=" ${STORE_SETTINGS}_$name"
done
[ -z "$missing" ] || fail "no copy to $STORE, settings are missing:$missing"

address="$STORE_URL"
[[ "$address" == *://* ]] || address="https://$address"
[[ "$address" =~ ^https?:// ]] ||
  fail "no copy to $STORE: ${STORE_SETTINGS}_URL must begin with https://"

region="${STORE_REGION:-auto}"
if [[ "$region" == auto && "$address" =~ ^https?://s3\.([a-z0-9-]+)(\.[a-z0-9-]+){2,} ]]; then
  region="${BASH_REMATCH[1]}"
fi

dumps=(backup/*)
[ "${#dumps[@]}" -gt 0 ] || fail "no copy to $STORE: there is no dump to send"
files=("${dumps[@]}" vault/*)

export AWS_CONFIG_FILE="$RUNNER_TEMP/aws-config"
# A store on its own domain serves buckets as paths, not as bucket.host names.
printf '[default]\ns3 =\n  addressing_style = path\n' > "$AWS_CONFIG_FILE"
# Newer programs add checksum headers of their own, which some stores refuse on a plain put.
export AWS_REQUEST_CHECKSUM_CALCULATION=when_required
export AWS_RESPONSE_CHECKSUM_VALIDATION=when_required
export AWS_MAX_ATTEMPTS=3

# One whole put with its MD5: a bucket that locks its files refuses a file without that sum, and
# `aws s3 cp` sends a big one in parts. The store checks the bytes against it.
for path in "${files[@]}"; do
  file="${path#*/}"
  md5="$(openssl dgst -md5 -binary "$path" 2> /dev/null | base64)" ||
    fail "copy of $file to $STORE failed: its MD5 could not be made"
  aws s3api put-object --endpoint-url "$address" --region "$region" \
    --bucket "$STORE_BUCKET" --key "nightly/$file" --body "$path" --content-md5 "$md5" \
    --cli-connect-timeout 20 --cli-read-timeout 60 > /dev/null 2> "$errors" ||
    fail "copy of $file to $STORE failed: $(reason)"
done
echo "$STORE: ${#files[@]} files copied to nightly/"

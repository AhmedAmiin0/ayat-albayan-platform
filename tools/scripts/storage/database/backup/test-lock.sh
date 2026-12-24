#!/usr/bin/env bash
# db-backup.yml, step «Get the lock of the restore test» (docs/backups.md): the public half of the
# key that the job «restore» of this run makes, so that it can open the very copy of this night.
# The copy matters more than its test: whatever fails here is one yellow line and never red. Then
# the copy opens with the owner's key alone, and the job «restore» is red because it cannot open it.
# In: GH_TOKEN, which may read actions · LIMIT, the seconds to wait (180). Out: recipient.
set -uo pipefail
export LC_ALL=C LIMIT="${LIMIT:-180}"

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$here/../keys.sh"
key="$RUNNER_TEMP/test-lock/recipient.txt"

without() {
  echo "::warning::the copy of this night opens with the owner's key only, so its restore test" \
    "will be red: $1 (docs/backups.md)"
  exit 0
}

# The job «plan» runs packages of others and could upload a key of its own: wait.sh takes only the
# file that the named step has uploaded. It counts its seconds itself; the limit around it is for a
# call that hangs.
name="restore-key-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT"
GITHUB_OUTPUT=/dev/null NAME="$name" PAUSE=5 \
  JOB=restore STEP="Hand out the public half of the key" \
  timeout "$((LIMIT + 20))" bash "$here/../restore/wait.sh" > /dev/null 2>&1 ||
  without "the key of the test did not come"
timeout 60 gh run download "$GITHUB_RUN_ID" --repo "$GITHUB_REPOSITORY" --name "$name" \
  --dir "$(dirname "$key")" > /dev/null 2>&1 || without "the key of the test could not be fetched"

# One wrong sign in it and age would refuse the whole dump, so it is tried on an empty text first.
recipient="$(cat "$key" 2> /dev/null)"
[ "$(cat "$key" 2> /dev/null | wc -c)" = 1960 ] && is_public_key "$recipient" &&
  age -r "$recipient" < /dev/null > /dev/null 2>&1 || without "what came is no public key"

echo "recipient=$recipient" >> "$GITHUB_OUTPUT"
echo "the copy of this night opens for its restore test as well"

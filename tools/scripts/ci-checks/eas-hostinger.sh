#!/usr/bin/env bash
# EAS uses its own project environment for remote builds and updates. Check the selected
# profile before publishing. A stale project key would prevent sign-in after an update.
set -euo pipefail
: "${EXPO_PUBLIC_SUPABASE_ANON_KEY:?Set the repository variable HOSTINGER_ANON_KEY}"
values=$(FORCE_COLOR=0 npx --yes "$EAS_CLI" env:list --environment "$MOBILE_ENV" --format short \
  --include-sensitive | awk '/^EXPO_PUBLIC_SUPABASE_(URL|ANON_KEY)=/')
# Development may inherit the workflow defaults when it has no project settings.
if [[ "$MOBILE_ENV" == development && -z "$values" ]]; then exit 0; fi
for name in EXPO_PUBLIC_SUPABASE_URL EXPO_PUBLIC_SUPABASE_ANON_KEY; do
  grep -Fxq "$name=${!name}" <<< "$values" ||
    { echo "::error::Expo $MOBILE_ENV needs the Hostinger value for $name"; exit 1; }
done

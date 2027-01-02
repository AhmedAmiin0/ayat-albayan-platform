#!/usr/bin/env bash
# Release APK (x86_64) of one phone app for the emulator test (android-device.yml). The only
# differences from the store build are made here, on the generated android/ folder and the build,
# never in app.json, eas.json or the app code: clear text to the runner's local stack, usage reports
# to nowhere (no-reports.gradle), no check of the app links on the academy's hosts, debug signing
# (the template's default), no Firebase file. The update loader stays ON, because it decides when a
# pressed link reaches React, but it never checks on launch and its address is a closed port on the
# phone: no EAS channel can reach this build (no-updates.sh).
set -euo pipefail
app="$1"
out="$2"
here="$(cd "$(dirname "$0")" && pwd)"
dir="apps/$app-mobile"
pnpm --filter "$app-mobile^..." build
cd "$dir"
if [ "$app" = staff ]; then
  # app.config.ts always names a Firebase file; it is removed again after prebuild.
  echo '{}' > "$RUNNER_TEMP/no-firebase.json"
  export GOOGLE_SERVICES_JSON="$RUNNER_TEMP/no-firebase.json"
fi
npx expo prebuild --platform android --no-install --clean
manifest=android/app/src/main/AndroidManifest.xml
sed -i 's|<application |<application android:usesCleartextTraffic="true" |' "$manifest"
set_update() {
  local name="expo.modules.updates.$1"
  sed -i -E "s|(\"$name\" android:value=)\"[^\"]*\"|\1\"$2\"|" "$manifest"
  grep -qF "\"$name\" android:value=\"$2\"" "$manifest"
}
set_update ENABLED true
set_update EXPO_UPDATES_CHECK_ON_LAUNCH NEVER
set_update EXPO_UPDATE_URL 'http://127.0.0.1:9/'
sed -i 's| android:autoVerify="true"||' "$manifest"
grep -q 'usesCleartextTraffic="true"' "$manifest"
if grep -q 'autoVerify="true"' "$manifest"; then exit 1; fi
sed -i "/apply plugin: 'com.google.gms.google-services'/d" android/app/build.gradle
rm -f android/app/google-services.json
cd android
build() {
  ./gradlew assembleRelease -PreactNativeArchitectures=x86_64 --console=plain \
    --init-script "$here/central-mirror.gradle" --init-script "$here/no-reports.gradle"
}
# A busy host's 429 passes after a while; what was downloaded stays in the cache.
build || { sleep 90; build; } || { sleep 240; build; }
mkdir -p "$out"
cp app/build/outputs/apk/release/app-release.apk "$out/$app.apk"
ls -la "$out"

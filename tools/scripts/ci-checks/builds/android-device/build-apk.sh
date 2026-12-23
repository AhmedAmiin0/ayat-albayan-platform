#!/usr/bin/env bash
# Release APK (x86_64) of one phone app for the emulator test (android-device.yml). The only
# differences from the store build are made here, on the generated android/ folder, never in
# app.json, eas.json or the app code: clear text to the runner's local stack, updates off (no
# EAS channel may reach this build), debug signing (the template's default) and no Firebase file.
set -euo pipefail
app="$1"
out="$2"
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
sed -i 's|"expo.modules.updates.ENABLED" android:value="true"|"expo.modules.updates.ENABLED" android:value="false"|' "$manifest"
grep -q 'usesCleartextTraffic="true"' "$manifest"
if grep -q 'expo.modules.updates.ENABLED' "$manifest"; then
  grep -q '"expo.modules.updates.ENABLED" android:value="false"' "$manifest"
fi
sed -i "/apply plugin: 'com.google.gms.google-services'/d" android/app/build.gradle
rm -f android/app/google-services.json
cd android
./gradlew assembleRelease -PreactNativeArchitectures=x86_64 --console=plain
mkdir -p "$out"
cp app/build/outputs/apk/release/app-release.apk "$out/$app.apk"
ls -la "$out"

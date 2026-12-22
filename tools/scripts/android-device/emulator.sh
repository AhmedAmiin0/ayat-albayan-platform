#!/usr/bin/env bash
# One API 34 google_apis x86_64 phone (1080 x 2400, 420 dpi) in Arabic, booted headless with KVM.
set -euo pipefail
image='system-images;android-34;google_apis;x86_64'
sdk="$ANDROID_HOME/cmdline-tools/latest/bin"
export ANDROID_AVD_HOME="$HOME/.android/avd"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
mkdir -p "$ANDROID_AVD_HOME"
yes | "$sdk/sdkmanager" --licenses > /dev/null || true
"$sdk/sdkmanager" --install emulator platform-tools "$image" > /dev/null
echo no | "$sdk/avdmanager" create avd -n phone -k "$image" -d pixel_6 --force
cfg="$ANDROID_AVD_HOME/phone.avd/config.ini"
{
  echo 'hw.lcd.width=1080'
  echo 'hw.lcd.height=2400'
  echo 'hw.lcd.density=420'
  echo 'hw.ramSize=4096'
  echo 'disk.dataPartition.size=6G'
  echo 'hw.keyboard=no'
  echo 'hw.camera.front=emulated'
  echo 'hw.camera.back=emulated'
} >> "$cfg"
nohup "$ANDROID_HOME/emulator/emulator" -avd phone -no-window -no-audio -no-boot-anim \
  -no-snapshot -gpu swiftshader_indirect -change-locale ar-EG \
  > "$RUNNER_TEMP/emulator.log" 2>&1 &
adb wait-for-device
for _ in $(seq 1 180); do
  [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break
  sleep 2
done
[ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1 ] || { tail -50 "$RUNNER_TEMP/emulator.log"; exit 1; }
# -change-locale restarts the framework once after the first boot: the phone is ready only when
# its services answer three times in a row, 5 s apart.
ready() {
  for svc in window settings input package activity; do
    adb shell service check "$svc" 2>/dev/null | grep -q ': found' || return 1
  done
}
ok=0
for _ in $(seq 1 90); do
  if ready; then ok=$((ok + 1)); else ok=0; fi
  [ "$ok" -ge 3 ] && break
  sleep 5
done
[ "$ok" -ge 3 ] || { tail -50 "$RUNNER_TEMP/emulator.log"; exit 1; }
for key in window_animation_scale transition_animation_scale animator_duration_scale; do
  adb shell settings put global "$key" 0 || true
done
adb shell settings put system screen_off_timeout 1800000 || true
adb shell svc power stayon true || true
adb shell input keyevent 82 || true
adb shell getprop persist.sys.locale
adb shell wm size

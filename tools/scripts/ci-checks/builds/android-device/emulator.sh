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
# -change-locale restarts Android's framework after boot_completed (which stays 1), so every
# service answers once and then goes away: wait for that restart, then for a focused window.
for _ in $(seq 1 60); do grep -q 'Restarting framework' "$RUNNER_TEMP/emulator.log" && break; sleep 2; done
sleep 10
ready() {
  local name
  for name in package settings input window activity power; do
    [[ "$(adb shell service check "$name" 2>/dev/null)" == *': found'* ]] || return 1
  done
  adb shell pm path android > /dev/null 2>&1 || return 1
  [[ "$(adb shell dumpsys window 2>/dev/null)" == *'mCurrentFocus=Window'* ]]
}
passes=0
for _ in $(seq 1 90); do
  if ready; then passes=$((passes + 1)); else passes=0; fi
  [ "$passes" -ge 3 ] && break
  sleep 3
done
[ "$passes" -ge 3 ] || { echo 'Android did not settle after the locale change'; tail -50 "$RUNNER_TEMP/emulator.log"; exit 1; }
for key in window_animation_scale transition_animation_scale animator_duration_scale; do
  adb shell settings put global "$key" 0 || true
done
# A busy runner makes the phone's own launcher «not responding», and that dialog covers every app.
# Without dialogs Android closes what hangs, so a hang of our app still fails its flow.
adb shell settings put global hide_error_dialogs 1
adb shell settings put system screen_off_timeout 1800000 || true
adb shell svc power stayon true || true
# The academy's clock: Riyadh, as most of its families and staff.
adb shell service call alarm 3 s16 Asia/Riyadh > /dev/null || true
adb shell input keyevent 82 || true
adb shell getprop persist.sys.locale
adb shell wm size

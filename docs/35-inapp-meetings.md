# 35 — Meetings inside the mobile app

Owner 2026-10-30: «i want the meeting to be happening inside the app if the user was using the mobile app».
Branch `cloud/review-inapp-meetings`. **A native change: a new APK is required** (§4).

## 1. Scope

| Opens in the app (new) | Stays external |
|---|---|
| «ادخل الاجتماع»: internal / sales meetings (`POST /meetings/:id/join`) | a teacher's own fixed link (Zoom / Meet: `TeacherMeetingLink`, `TeacherLessonActions`) |
| «ادخل الحلقة»: the lesson classroom (`POST /lessons/:id/room/join`) | the guest / family web pages (`/public/...`), the web app itself (unchanged) |

The app calls the **same join endpoints** the web room uses. They already answer `{url, token, room, role}`
(`RoomJoinResult`). Until now the app read only the refusal and then opened the web page. No new route, no
server change, no new secret. The LiveKit token is held in memory only. It is never in a route parameter,
a log or the query cache.

## 2. Decision: B (the official LiveKit React Native SDK)

**A** (livekit-client on the installed `react-native-webrtc` 124.0.8, JS polyfills only) was rejected:

- LiveKit's React Native support is `@livekit/react-native`. Its `registerGlobals()` imports
  `AudioDeviceModule`, `audioDeviceModuleEvents` and `RTCAudioSession` from `@livekit/react-native-webrtc`.
  Those exist only in LiveKit's fork. It also needs its own native module (`LivekitReactNativeModule`:
  `AudioSession`, audio outputs, native events). So the SDK cannot run on upstream react-native-webrtc.
- The fork's README: «a fork … with a different underlying WebRTC fork» (webrtc-sdk M144, simulcast and
  E2EE patches), «primarily to be used in conjunction with the LiveKit React Native SDK». The installed upstream
  module is libwebrtc M124 (Jitsi's build).
- Using livekit-client without the SDK means rewriting its globals by hand: `LiveKitReactNativeGlobal`,
  URL, streams, `crypto.randomUUID`, `Array.prototype.at`, `Promise.allSettled`, `DOMException`. Even then there is
  no audio routing (speaker / earpiece / Bluetooth) and no iOS audio-session handling. Simulcast and
  adaptive-stream on an M124 build that LiveKit does not test is a further risk. jest-expo cannot prove any of
  it: there is no WebRTC in Node, so a passing test would only prove the mocks.

Risk list for A (why it is too fragile): audio routing (none: only expo-audio's coarse earpiece flag), the
iOS audio session (not configured), the Android audio focus and type (default media, not communication),
simulcast encodings and codec preferences on M124, untested data channels (chat / board topics), a
silent breakage on every livekit-client upgrade, and no supported path from LiveKit.

**B**, pinned exactly (each at least two weeks old on 2026-10-30):

| Package | Version | Released | Why |
|---|---|---|---|
| `@livekit/react-native` | 3.0.0 | 2026-09-11 | the SDK: `registerGlobals`, `AudioSession`, `VideoTrack` |
| `@livekit/react-native-webrtc` | 144.2.0 | 2026-09-11 | the fork the SDK requires (`^144.2.0`). It **replaces** `react-native-webrtc` 124.0.8 |
| `@livekit/react-native-expo-plugin` | 1.0.3 | 2026-09-23 | calls `LiveKitReactNative.setup()` at app start (Android), with the communication audio type |
| `livekit-client` | 2.22.3 | 2026-09-07 | the same version the web resolves (already in the lockfile) |

`@config-plugins/react-native-webrtc` 15.0.2 stays. It only writes permissions and the iOS texts, and it
names no package, so it serves the fork as well.

## 3. How it works

- **Flag** `meetings_in_app` (classroom settings, public, **default true**). Off = the browser, as before.
  It is read from `/settings/public`, and it needs no migration: the config seeder seeds it like every key.
- **Choice** (`classroom/room/model/room-mode.ts`): app when the flag is on **and** the native module is
  present (`NativeModules.LivekitReactNativeModule`, loaded lazily like the calls code). Otherwise the
  browser link opens. An older APK never crashes at boot: nothing imports the SDK at module scope.
- **Press**: the join API is called first, as today, so a refusal still reads in the sheet. On success
  the token is handed to the room screen in memory (`join-handoff.ts`), and the root stack opens
  `/room/<lesson|meeting>/<id>` full screen, for every signed-in tree.
- **Room screen** (`classroom/room/screen`):
  - permission step with the MSA reason, then the camera and microphone request. Android uses
    `PermissionsAndroid`. iOS asks inside `getUserMedia`. A refusal joins without that device and says so;
    «لا تسأل مجددًا» offers «افتح الإعدادات».
  - what the phone refuses now, of what is wanted, is said before joining in one line (the microphone, the
    camera, or both) with the one button that helps: allow, or «افتح الإعدادات» with the steps there. Neither
    button shows on while its device is refused. The line stands over the camera, which gives way to it,
    so its button stays in view at twice the text size too. «انضم» stays under the part that scrolls.
  - one place (`state/wish`) holds what the person last wanted, in the preview or the room, whichever came
    later. Before any press it is the kept choice before a family's lesson; the staff's preview and a
    meeting's start with both on every time. From the push, in both apps, it is the microphone on and the
    camera as kept. A join and a rejoin turn on just that. Going in keeps the camera as it was shown for this
    visit, so one refused then and allowed later stays off until pressed; a refused microphone stays wanted.
  - «انضم» of a lesson keeps the choice for later lessons: what was pressed in the preview, never what was
    pressed in the room, so a mute there never makes a later lesson start silent. A meeting takes nothing
    from it into the lessons. So the line «نحفظ اختيارك هذا» shows only before a family's lesson, not before
    a meeting and not to the staff, whose preview shows every time. It does not show from the push either:
    the microphone is on there whatever is kept, and «انضم» leaves a microphone kept off as it was.
    Nor while the phone refuses a device: the next lesson then asks again before it goes in. Turned
    off by hand, the camera stays off for the family, and from the push. Joined before the kept choice is
    read, only what was pressed changes it.
  - an older app version kept the choice of a meeting too, so a microphone it kept off counts as «not chosen»:
    the preview shows once more, with the microphone on and the camera as it was kept, and «انضم» keeps what
    is chosen there. What this version keeps carries a mark (`v` in `native/device-memory.ts`).
  - a camera the phone refused is no choice: it is kept as «not chosen», unless the person pressed its button
    or it was kept before. «Allow» to the phone's question then chooses it on, also when its button in the
    room asked; so does «اسمح وتابع», which asks for both by its words. Allowed in the settings, the preview shows once more, also after a press in the room.
  - «تابع دونهما» takes nothing into the room that the phone came to allow while that step was up: the preview
    shows it and waits for «انضم».
  - the phone gets one question at a time (`state/use-one-question.ts`). In the room the camera button asks
    for the camera alone. When Android rebuilds the app's window under its box, the answer is lost: one
    second after the return to the app the wait ends, and what the check says by then counts.
  - in the room, a microphone that was wanted but is off gets one card with its button («اسمح بالميكروفون»,
    «افتح الإعدادات», «إعادة المحاولة» or «شغّل الميكروفون») and a cross. A new try keeps the card, its button
    busy. Only the card's line gives way: it scrolls in at most 30 % of the room, and never gets lower than
    one line; the button and the cross always show. While the card is up the staff's share rows fold
    behind «المزيد», again when a page or the board takes the stage, and scroll in what the room has left.
    They give way before the card's line, down to one button; a pupil's rows (the video and the screen
    share, each once the teacher allows it) stay, unless a page is on the stage. «المزيد» takes a line of
    its own, only while the card is up, where the first button's label would be cut. So on a small phone
    with large text the one button in sight can be «المزيد» alone, the first button scrolled out below it.
    A press on it then scrolls to a new row, as far as that row needs and never past the one after «المزيد»;
    folded, the button that stops a running share is the one in sight (`ShareRows/use-rows-scroll.ts`).
    iOS tells only when the microphone is turned on, so there only this card says that it is off.
  - a camera that was asked for but is off gets the same kind of card in the same place, with the same limits:
    refused by the phone once its button was pressed, or not started after a press, at the join, on a change of
    sides or on the return to the app, or not brought back by LiveKit with a full reconnect
    (`native-local/native-lost-camera.ts`). «إعادة المحاولة» tries again and shows that it runs. After a press it
    stands before the microphone's, until it is closed or the microphone is pressed; otherwise the microphone's
    stands first, as not being heard is worse. Android answers that the camera is open before it is, so one that
    another app holds can still show a black picture with no card.
  - the staff can turn one's microphone or camera off; one notice says which, and how to turn it on again. Its
    words name the administration and the teacher, as only an admin can do it to a teacher. The share rows make
    room for it as for the card, and it takes 30 % of the room at most, where its words scroll. With the camera
    alone off it has a cross, as one may leave it off.
  - without a card the staff's rows give way too, over the videos as over a page or the board, «المزيد» open or
    closed: the books and their hide button can take two lines (docs/82 §4), and a request and the ring button
    stand in the same column. The rows give up only what is missing, down to one button, after the stage has
    given all it has.
  - the round buttons stay within the window's height for as long as the least heights of all parts fit in
    it. On a phone of 360 by 640 with a button bar (592 left) they always fit without a card, up to text at 2.
    With the card up they do not fit:
    - for a teacher with a screen request and the ring button from text at 1.3 (English 1.15), and after an
      unanswered ring, whose line stays under that button, at every text size;
    - for a teacher with the request alone at 2;
    - for a teacher with the ring button alone at 2 in English; after an unanswered ring from 1.8 in English
      and at 2 in Arabic;
    - for a pupil with both rows from 1.8.

    This is about heights only. On a phone 360 wide the row of round buttons is also wider than the screen,
    from text at 1.3 in Arabic and 1.8 in English, card or no card, so «غادر» runs past the side.
  - a microphone opens only by a press, or on the way back from the card's own «افتح الإعدادات» on Android
    (on iOS changing that switch closes the app). On that way back the phone is asked, since its check cannot
    tell «ask every time» from blocked; before joining, the line then offers «allow» again. Allowed any other way, such as for a voice note in the
    chat, it stays off until the button is pressed.
  - a microphone held by a phone call or another app is not noticed: the room shows it on.
  - the app's error report gets the reason alone (`room microphone off: blocked`, `room camera off: failed`),
    each once a visit; the family app sends no reports, so there it stays on the phone.
  - a preview of one's own camera, with mic and camera toggles, before «انضم». It says when the camera is
    opening, and when it did not start: its button is then off, and pressing it tries again. «انضم» goes in
    with what the buttons show.
  - in the room: كتم / الكاميرا / تبديل الكاميرا / مكبر الصوت ↔ السماعة / مغادرة (red).
  - front ↔ back is one change at a time: the button shows that it runs and takes no tap meanwhile. The mirror
    follows the side the phone really opened (a phone without a back camera opens its front one again). Where
    the other side does not open, the one before is opened again.
  - a participant grid with names. Two people stand side by side or one over the other, whichever shows more of
    the picture that is cut most in the room that is left (`model/room-grid.ts`): two phones held upright stand
    side by side, two laptops stack. One has the whole grid, three and more stand in twos. A shared screen is
    shown first and full width (viewing only). Our apps name their camera's track `camera-upright`: they tell
    LiveKit the size of the phone's sensor, which lies on its side, though every picture they send is upright. An
    app from before that name counts as wide, as a laptop does.
  - «جارٍ إعادة الاتصال…» while LiveKit reconnects. Separate screens for ended, removed and «opened
    elsewhere» (duplicate identity). A failed connect offers «حاول مرة أخرى».
  - **«فتح في المتصفح»** on every state of the screen: it leaves the room and opens the web page.
  - RTL, the theme tokens, the dark «cover» surface of the calls screens.
- **WhatsApp calls** (docs/28) now load `@livekit/react-native-webrtc` (the same API:
  `RTCPeerConnection`, `mediaDevices`). Their behaviour is unchanged. Check them on the new APK.

## 4. Native impact

- Dependencies: the three native packages above, and `react-native-webrtc` removed. `app.json` adds the
  LiveKit expo plugin (`android.audioType: communication`). The microphone and camera texts now name the
  meetings too (`mobileRoom.native.*`).
- `expo.version` **0.3.0 → 0.4.0**. `runtimeVersion` follows the app version, so an OTA built from this code
  never reaches the 0.3.0 APK, which lacks the module. `native-changes.mjs` reports this PR as a native change.
- **Family app** (docs/50 §7, owner 2026-11-16): the room is in `@ab/mobile-kit`, behind
  `family_meetings_in_app` (default off), and needs family APK **0.3.0** (the native packages above). On 0.2.0,
  or with the switch off, the lesson opens in the browser as before.
- `SYSTEM_ALERT_WINDOW` stays blocked. Screen **sharing** from the phone is not offered
  (`enableScreenShareService` stays off: no MediaProjection service runs).

## 5. Background

- **Android**: the app has no foreground service (`FOREGROUND_SERVICE`, declared by
  `@livekit/react-native` for screen share, is blocked in `app.json`). The remote audio keeps
  playing while Android keeps the process alive. From Android 9 the microphone is silenced in the background,
  and the camera is closed: a minute after the app went out of sight, on newer versions sooner, and at once when
  another app opens it. A foreground service (`FOREGROUND_SERVICE_MICROPHONE`, e.g. through notifee) is a
  follow-up native change.
- **Back in the foreground** the room and the microphone resume by themselves. **The camera does not**, and nothing
  tells the app: its track still reads as live, while the others see a frozen picture. So after an absence of
  three seconds or more the app opens a camera that was on once more, on its side, in the room and in the
  preview (`state/absence`; `RoomClient.reviveCamera`, LiveKit's own restart of the track):
  - not after one of the phone's own boxes, unless it stood for a minute. From its answer on the three seconds
    count: the box that asks to share the screen can lead straight into the app that is to be shared;
  - not under a press or a change of sides that still runs, and not in a room that is over;
  - while LiveKit reconnects it waits, as a full reconnect opens the camera itself;
  - if it cannot open, the camera is turned off and its card says so. The same card shows when LiveKit itself
    could not open or send it again with a full reconnect, also without an absence.

  Frames sent are no sign of a lost camera: with nobody watching, LiveKit sends none (dynacast).
- **iOS**: no `UIBackgroundModes: audio`, so iOS suspends the audio in the background. Same follow-up. The system
  should give the camera back by itself; the app opens it again there too.

## 6. Tests

jest-expo with a fake LiveKit client (no native module in Node): the screen's states (permission, preview,
connecting, connected with a grid, reconnecting, ended / removed / duplicate / failed), the controls, the
browser fallback, the flag and the press. Pure helpers (room mode, grid layout, permission answers, room
phase, snapshot) are unit-tested. The web is unchanged.

## 7. OWNER STEPS

1. Build and install the **new APK (0.4.0)**. CI never builds it (owner: never trigger EAS from a routine).
2. On a real device, check a meeting and a lesson: preview, mute, camera, switch camera, speaker / earpiece,
   a second participant, and turning wifi off and on (reconnect).
3. Check a WhatsApp call on the new APK (the WebRTC module changed underneath it).
4. To go back to the browser without a new APK: turn **`meetings_in_app`** off in «القيم» → الحلقات عبر الإنترنت.

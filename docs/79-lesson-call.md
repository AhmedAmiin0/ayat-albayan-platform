# 79 · Ring to join (lesson call)

During a lesson, the teacher can ring a student who has not come in, and a student can ring a
teacher who has not come in. The phone that rings shows a call screen over the lock screen.
Swiping «اسحب للانضمام» opens the app straight into the lesson room.

## 1. Owner decisions (2026-12-18)

- **Both directions.** Teacher → student and student → teacher. Only inside our apps; the
  WhatsApp calling module stays off.
- **Limit: at most 2 rings per side, per student, per day.** A third press is refused.
- **Looks like a phone call.** The screen shows over the lock screen. Answering opens the lesson
  room. This is native code, so it ships in the next store build (no OTA phase).
- **Approved look: style C.** A «اسحب للانضمام» slider with a small red «رفض» pill. The drawings
  and motion are listed in §4. Canvas: `https://claude.ai/artifact/7ztwD3Q9a3mDbhgQbmknCB`
  (boards StyleNight = dark, StyleNightLight = light).
- **The screen follows the theme:** green and gold in dark mode, light in light mode. The app's
  own appearance choice (`appearance`: auto / light / dark) wins over the phone's.
- **Content stays short:** name, «يرنّ عليك: الحلقة بدأت», and a time and type chip. No lesson
  card and no quick replies.

This reverses docs/72 Part 7 item 8 («no direct ringing calls»). It also differs from docs/76
§4-B («never loops») for this call only: the call rings for up to 30 s. The attend ring is
unchanged.

## 2. Behaviour

- **Who may ring.**
  - Teacher → student: the lesson's teacher, or staff with lesson access.
  - Student → teacher: the family of a student on the lesson, from the family app or web.
- **When the button shows.** All four must hold:
  - the lesson window is open (15 min before the start until the end, `lessonWindow`);
  - the configurable join window is open (the settings `joinWindow()` read by `assertWindowOpen`),
    so Answer never lands on
    `join_not_open_yet`;
  - the other side is not in the room (room presence from the LiveKit webhook);
  - rings are left for today.

  The server checks all four again on every press (`server_now`, never the client clock).
- **The limit.**
  - The count is per (student, direction, academy day), with the day in `academy_timezone`.
  - The limit is `lesson_call_daily_max`, default 2.
  - The database enforces it: `seq` is 1..max and (student, direction, day, seq) is unique, so a
    race can never get a third ring.
- **Ringing.**
  - The phone rings for `lesson_call_ring_seconds` (default 30). The sound loops and stops by
    itself.
  - It rings every phone of the callee:
    - a student call rings the student and the guardian's phones;
    - a teacher call rings the teacher's phones.
- **Outcomes.**

  | Outcome | Ring state | What happens |
  |---|---|---|
  | Swipe on any phone | `answered` | A cancel push stops every other phone. The phone asks for its unlock (PIN or fingerprint), then the room opens. The room never shows over the lock screen. |
  | «رفض» | `declined` | The caller sees «رفض [الاسم] الاتصال». |
  | No answer in time | `missed` | The callee keeps a notice, «فاتتك مكالمة الحلقة». The caller sees «لم يُجب». |
  | The callee joins the room some other way | `answered` | The presence webhook does it, and the cancel push stops the ringing. |
  | The caller leaves or the lesson ends | `cancelled` | The cancel push stops the ringing. |

- **The caller's screen.** The button shows «جارٍ الرنين…» while ringing, then the result.
  After the limit it shows «رننت مرتين اليوم» (canvas board 1, tweak ringsLeft).

## 3. Where it runs

| Surface | Ring button | Receives the ring as |
|---|---|---|
| staff-mobile (Android, new build) | lesson card + inside the room | full-screen call |
| family-mobile (Android, new build) | Today/child lesson card + chat call button | full-screen call |
| Older app builds, iOS | yes | a loud visible push on the `lesson_ring` channel; tap opens the room |
| staff-web, family-web | yes, same rules | bell + web push (existing VAPID); click opens the room |

Devices report a capability when they register for push:
- `call_screen` (the native module is present);
- `full_screen_ok` (Android 14+ permission is granted).

The API sends the data-only call push only to devices with `call_screen`, and the visible
fallback to everyone else, so nobody gets silence. Without `full_screen_ok`, the same native
notification shows as a ringing heads-up banner with the slider's two actions.

## 4. The call screen

- **Rendering.** React Native renders it in its own Android activity, `LessonCallActivity`. The
  activity has `showWhenLocked`, `turnScreenOn` and `excludeFromRecents`, and it registers the
  RN component `LessonCall`. Only that component mounts, never the app's navigation, so nothing
  else of the app shows over the lock screen. With RN rendering, the design stays in TypeScript
  with kit tokens and ar.json strings, and needs no Kotlin UI.
- **Drawings and motion** (react-native-svg + reanimated, both already in both apps):
  - a gold mihrab arch around the caller's initial (initials only, never a person);
  - a glowing lantern swinging under the arch, with an arch window and no cross;
  - a faint arcade of arches along the bottom;
  - ring pulses around the initial;
  - a rahl icon by the academy name;
  - a shine across the slider, and the slider handle nudging.
  All motion stops under reduce-motion, and the screen still looks finished without it.
  No star, rosette, sparkle or cross shape of any kind, and no living being: only the arch, dome,
  minaret with a crescent, crescent, lantern, mushaf on a rahl, arabesque and calligraphy.
- **Short screens.** Below the board's height the arch scales down from its top
  (`callScreenSize.fit`), so the decline pill and the footnote stay on screen.
- **Theme.**
  - The headless task reads the saved `appearance` and passes `dark` or `light` to the activity.
  - dark = palette.dark-based green and gold (C1); light = C2.
  - Every colour comes from `@ab/catalog` theme tokens. Any new token, such as the lantern glow,
    is added there first.
- **Direction.** From `profiles.locale` (start/end, no hard RTL), as everywhere else.
- **Answer.** The activity calls `requestDismissKeyguard`, then opens the room deep link through
  MainActivity:
  - family: `ayatalbayanfamily://room/<lessonId>?student=<studentId>`;
  - staff: `ayatalbayan://room/lesson/<lessonId>`.

## 5. Pieces

**DB.** Expand-only migrations in the reserved range 20261226000100–199.
- `lesson_rings` columns:
  - id, lesson_id, student_id, direction (`to_student` | `to_teacher`);
  - caller_profile_id, academy_day date, seq smallint;
  - state (`ringing` | `answered` | `declined` | `missed` | `cancelled`);
  - decline_token_hash, created_at, ended_at.
- Constraints: unique (student_id, direction, academy_day, seq) and a check on seq.
- RLS is on, and an index on (lesson_id, state).
- `push_device_sessions` gains `call_screen` and `full_screen_ok` (boolean, default false).
- Settings (key/value, seeded by the module): `lesson_call_enabled` (false),
  `lesson_call_daily_max` (2), `lesson_call_ring_seconds` (30).

**API.** NestJS module `teaching/lesson-call`, with zod contracts in
`packages/shared/src/teaching/lesson-call.schemas.ts`.
- **Routes.**
  - `POST /lessons/:id/ring` for staff.
  - `POST /portal/students/:id/lessons/:lessonId/ring` for the family.
  - `GET` of the button state (window, presence and rings left, plus `server_now`).
  - `POST /public/lesson-rings/:id/decline` with a single-use token, because a killed app has no
    session.
- **Errors.** Refusals are typed issue codes: `call_window_closed`, `already_in_room`,
  `daily_limit`, `call_disabled`.
- **Events.** `lesson_ring.updated` goes through the outbox. The clients invalidate their keys
  from the client-core map.
- **Push.**
  - `lesson_call`: data-only, high priority, ttl = the ring seconds, with no title, body or
    channel. The data holds ids only: ringId, lessonId, studentId, the caller's display name, and
    the decline token.
  - `lesson_call_cancel`.
  - The visible fallback kind.
  - Deduplication by ringId.

**Mobile.**
- Shared logic and UI live in `packages/mobile-kit`:
  - the `lesson-call.port.ts` port;
  - the `native` and `noop` adapters;
  - the `LessonCall` screen component.
- A local Expo module `lesson-call` (Kotlin) with a config plugin:
  - the `USE_FULL_SCREEN_INTENT` permission;
  - the activity and a decline receiver;
  - a `lesson_call` channel (ringtone usage, our ring sound in `res/raw`);
  - `NotificationCompat.CallStyle`, a full-screen intent, an insistent sound, and
    `setTimeoutAfter`.
  - No foreground service: both apps keep blocking `FOREGROUND_SERVICE`.
- family-mobile gains `expo-task-manager`. Both apps register the data-only background task.
- On Android 14+, the app checks `canUseFullScreenIntent` once and opens the system setting with
  an explanation. Without the permission, the banner fallback applies.
- In the foreground, the same activity shows. The family foreground push handler lets
  `lesson_call` through.

**Web.** Ring buttons on the staff classroom and the family lesson card, plus the bell and web
push for incoming rings.

## 6. Rollout

1. **One feature PR**, built by a Workflow: DB + API / push + native module / staff-mobile /
   family-mobile / web, then an integrator and a design review. It goes to develop with
   `lesson_call_enabled` OFF, so the server side is dark until switched on.
2. **Internal APKs** of both apps, built in CI on the runner (`mobile.yml`, builder github).
3. **Testing, by the owner, with test accounts only:**
   - with the app killed, the call shows over the lock screen;
   - Answer opens the room after the unlock;
   - with the full-screen permission revoked, the banner fallback still rings;
   - «رفض» and «لم يُجب» show on the caller's side;
   - the third ring is refused.
4. **The store build** of both apps, together with #1601 (phone share).
5. **The switch:** `lesson_call_enabled` ON in /admin/settings after both apps have updated.

**Owner steps:** the Play Console full-screen intent declaration for both apps (a real-time
teacher ↔ student lesson call), at submission.

## 7. Not in scope

- iOS full-screen calls (needs an Apple account and VoIP pushes).
- Ringing outside lesson time.
- Quick replies.
- Recording (stays off).

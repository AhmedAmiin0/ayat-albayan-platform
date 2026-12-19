# 76 · Attendance ask and ring before a lesson

Owner, 2026-12-18: «send in app notification / push notification for both teacher and student and if
the student or the teacher didnt approve or respond … before the lesson starts with at least 10 mins
the app rings once and rings one more time if there was no action … from each side». Ring kind:
«go with A first then B».

## 1. Intent

Fewer late or missing teachers and students. Before every lesson, each side is asked «will you
attend?». A side that has not answered gets a loud ring at 10 min before the start, and a second
one if it still has not answered. The two sides are independent: a student who confirmed and joined
never rings, while a teacher who has not answered still does.

## 2. Goals, non-goals, anti-goals

- Goals: one ask (bell + push) per side per lesson; up to two rings per unanswered side; one tap on
  any of them opens the lesson with «سأحضر» / «لن أحضر» ready; works on Android phones (both apps)
  and on the web as a normal push. Buttons on the banner itself are best-effort (see §5).
- Non-goals: iOS ringing (no Apple account; the server already pushes to iOS through Expo, so iOS
  gets the normal notification); WhatsApp copies of the ask or the rings; any new admin screen
  beyond the settings keys.
- Anti-goals (a failure even if it works): ringing a side that already answered or joined; ringing
  for a cancelled, moved-away or started lesson; ringing twice for the same slot (dedup); a ring
  that cancels or declines a lesson with one tap on the lock screen; a phase-A change that needs a
  store build (mobile changes ship by OTA: JS only, no native module, permission or app.json change).

## 3. What exists today (reuse, do not rebuild)

| Need | Already there |
|---|---|
| Teacher «approve» | `lessons.teacher_confirmed_at` via `teacher_confirm_lesson` RPC (docs/46 D1; migration 20261111000200) |
| Teacher «reject» | teacher cancel with a reason (`teacher-me/teacher-cancel.*`, docs/72 Part 7) |
| Family «approve» / «reject» | portal lesson options `confirm` / `decline` (client-core `lesson-options.ts`; family app + family web) |
| «Joined» | `classroom_participants.entered_at` per identity + role (LiveKit webhook, `room-presence.repo.ts`) |
| Family push targets | `familyTargets` (guardian + the student's own login), `PushService.notifyProfiles` |
| Per-minute job pattern | `family-push.job.ts` (Ticker every minute, pure `*.plan.ts`) |
| Retiming clears old answers | `edit_lesson_time` clears both confirmations and renames `lesson_needs_confirmation:<id>:%` push keys |
| Expo push | `expo-push.ts` `expoMessages`: today always `channelId: 'default'`, `sound: 'default'` |

## 4. Approaches

- **A, loud notification (chosen first).** A new Android channel `lesson_ring` created by the apps'
  JS at start-up: importance MAX, default system sound on the ringer stream
  (`audioAttributes.usage = AndroidAudioUsage.NOTIFICATION_RINGTONE`), a hard vibration,
  lock-screen public, `bypassDnd: false`. The owner chose that silent mode and Do Not Disturb mute
  the ring like a call (not an alarm that sounds through both). Android fixes a channel's sound
  and usage the first time the phone creates it, so changing this later needs a new channel id.
  Two action buttons via `setNotificationCategoryAsync` (best-effort, §5). All of it is in the
  installed expo-notifications binary: ships by OTA to staff 0.9.0 / family vc13.
- **B, call-style ring (chosen second).** Full-screen over the lock screen with a custom ring
  sound of a few seconds that stops by itself (never loops; only the ring-to-join call of docs/79
  loops, up to 30 s). Needs a native module, a sound file
  and the
  `USE_FULL_SCREEN_INTENT` permission: a new store build for both apps, batched into the next
  planned one. Google Play only grants full-screen intents by default to calling and alarm apps
  (Android 14+), so B must check the permission, send the user to the system setting once, and fall
  back to A when it is not granted. Library choice (notifee, an Expo module of our own, etc.) is
  made when B is planned; B's mechanics get their own short section added to this doc then.
- Dropped: WhatsApp ring (not a ring, costs templates); a scheduled local notification on the
  phone (cannot see the other side's answer or a join; the server already knows both).

## 5. Behaviour (phase A)

Timeline per lesson, T = `starts_at`, for each side separately:

| Window | What | To whom |
|---|---|---|
| [T − `reminder_minutes_before`, T − first) | **Ask**: bell row + push on the `default` channel | each side not answered yet |
| [T − first, T − second) | **Ring 1**: bell row + push on `lesson_ring` | each side still unanswered |
| [T − second, T) | **Ring 2**: same as ring 1 | each side still unanswered |

first = `lesson_ring_first_min` (default 10), second = `lesson_ring_second_min` (default 5),
`reminder_minutes_before` = the existing reminder lead time. Nothing is sent at or after T.

- **Short rings** (owner: «dont make it a long ring»): each ring is one short sound and one short
  vibration (three 600 ms buzzes, ~2 s), never looping or insistent; no `FLAG_INSISTENT`, no repeat until
  answered. Two rings per side at most, then silence.
- **Late or short lead.** A lesson booked or moved inside a window gets only that window's notice.
  When `reminder_minutes_before ≤ first` the ask window is empty and ring 1 is the first notice
  (never an ask after or together with a ring).
- **Sides.** Teacher side = the lesson's teacher login (staff app + teacher web). Family side = per
  student of the lesson, the guardian and the student's own login (`familyTargets`); an answer from
  either counts for that student. Per-profile dedup keeps the sides apart.
- **Answered** (stops that side's notices):
  - teacher: `teacher_confirmed_at` set, OR the teacher's `classroom_participants.entered_at` set,
    OR the lesson is no longer open (teacher cancel included). An `entered_at` before the lesson's
    `time_edited_at` was for its old time and counts only while that person is still inside
    (`left_at` null): `edit_lesson_time` keeps the room's rows, and a join after the move is a new
    row.
  - family (per student): the lesson's status is `confirmed`, OR any `lesson_proposals` row with
    `requested_by = 'family'` for the lesson, whatever its status (pending, approved, rejected or
    withdrawn), OR that student's `entered_at` set (their login, their guardian's, or a join link
    made or sent for them: `student_id ?? sent_for_student_id`; since the move, as above), OR the
    lesson is no longer open. Owner
    2026-12-18: «if the family took action dont rering»: any family action on the lesson stops its
    rings, even a request staff later rejected. Family confirm works whether
    `lesson_confirmation_required` is on or off (`portal-actions.service.ts`).
  - «Joined» is known only for platform (LiveKit) lessons. On Meet lessons only a tap answers, so
    someone already in Meet who never tapped still rings (accepted; see §6 on when to switch on).
- **Back-to-back lessons** (my call): ring anyway. The ring is one short sound and the teacher or
  student can tap «سأحضر» for the next lesson early.
- **Dedup** (rule 8): kinds `lesson_attend_ask` and `lesson_attend_ring`; subjects `lesson:<id>` for
  the ask and `lesson:<id>:1` / `lesson:<id>:2` for the rings, so PushService's key is
  `<kind>:lesson:<id>[:n]:<profile>`. `edit_lesson_time` renames keys matching
  `lesson_attend_%:lesson:<id>%` exactly as it does `lesson_needs_confirmation:<id>:%`, so a moved
  lesson asks and rings again for its new time.
- **Tap.** Tapping the ask or a ring opens that lesson (staff app: the teacher's lesson; family app:
  the lesson card) with «سأحضر» / «لن أحضر» at hand; «لن أحضر» is the existing decline (family) or
  cancel (teacher) form, which still asks its reason. Nothing is answered without opening the app.
- **Banner buttons (best-effort).** The push also carries `categoryId: 'lesson_attend'` with the two
  buttons, both `opensAppToForeground: true`: «سأحضر» confirms on open, «لن أحضر» opens the form.
  The push names the start it asked about (`startsAt`); «سأحضر» sends it as `expectedStartsAt`
  and the API answers 409 `lesson_moved` when the lesson moved since, so a banner left from before
  a move never confirms the new time. Either button takes its banner away (Android removes it on a
  body tap only). The family app shows the ask and the rings while it is open (its foreground
  handler; other family kinds stay as they were).
  Expo sends a push with a title as an FCM notification message, which Android may show without
  the buttons while the app is closed; that is accepted, the tap above always works.
- **Group lessons.** The family cannot act on a group lesson (`isFamilyOwn`), so the family side is
  neither asked nor rung there; the teacher side is.
- **Web.** The ask and rings arrive as ordinary web pushes / bell rows; no looping sound.
- **Phones without the ring channel.** Expo: a push naming a channel the phone has not created «will
  not be displayed». So the app reports the channel at push registration and the server sends
  `lesson_ring` only to those devices; every other device gets the ring on `default` (normal sound,
  still delivered). A phone gains the channel on its first open after the OTA.

## 6. Switches and settings (DB settings registry, /admin/settings, audited)

- `lesson_attend_ring_enabled` boolean, **default false**. OFF = no ask and no rings, nothing else
  changes. Independent of `lesson_confirmation_required`. Best switched on once lessons run on the
  platform classroom (after `fix/platform-link-only` #1570 is deployed and the platform switch is
  on), so joining counts as an answer; it works before that with taps only.
- `lesson_ring_first_min` integer, default 10, `lesson_ring_second_min` integer, default 5;
  first > second ≥ 1 (validated by the settings schema).
- Notification rules catalogue: new rows `lesson_attend_ask` and `lesson_attend_ring`, channels
  `['bell', 'push']` like the other family rows (the bell row is also the dedup record, so a
  push-only row is not possible without changing PushService: not done), audience `guardian`,
  alsoTo `teacher`; both kinds allowed for the teacher and family roles in `kind-permissions.ts`.
- Arabic texts in `ar.json` (`notifications.lesson_attend_ask` / `lesson_attend_ring`, MSA), naming
  the student and the time in the reader's time zone.

## 7. Where the change lands

- `packages/shared`: catalogue rows, push kinds, kind permissions, `ar.json` texts;
  `packages/settings`: the three keys.
- `apps/api`: a new per-minute `lesson-attend` job (pure `lesson-attend.plan.ts` decides who is due;
  a repo reads upcoming open lessons with both answers, family requests (any status) and
  `entered_at` in one batched query; sends through `PushService.notifyProfiles`); the push device registration
  accepts `ringChannel: boolean`; the dispatch layer picks `channelId` per device and `categoryId`
  per kind from lookup tables (default stays `default`).
- One migration: `push_device_sessions.ring_channel boolean not null default false`; and
  `edit_lesson_time` also renames the `lesson_attend_*` keys, copied from its newest definition
  (`20261123000200_teacher_clash_lock.sql`; an older copy would drop the teacher clash lock).
- `apps/staff-mobile` and `apps/family-mobile`: create the `lesson_ring` channel and the
  `lesson_attend` category at start-up, before push registration, and register with
  `ringChannel: true` once the channel exists; route the tap and the two action identifiers in the
  existing tap handlers (`useNotificationHandling`, `use-push-taps`).
- Rules 1–25 apply; the plan logic is pure and unit-tested (≥ 80 %), and its timing/status logic
  gets mutation tests (rule 14).

## 8. Left to the builder

Exact file split and names inside the modules above; Arabic wording (MSA, domain vocabulary);
vibration pattern; how the confirm-on-open reuses the existing confirm calls.

## 9. Ring from the room and the call screen (PR 1, OTA)

Owner, 2026-12-19: ring design C («نمط ج»), the green and gold screen in the dark theme and its
light version in the light theme, with «اسحب للانضمام»; flow boards 1 to 6 (teacher in the lesson,
student's phone, room, student app, teacher's phone, after «رفض»). PR 1 is JavaScript only and
reaches staff 0.9.0 and family vc13 by OTA: no native module, permission, config plugin, asset
or `app.json` change, and no `package.json` change in either app or in `packages/mobile-kit`.

### 9.1 Who rings whom

- **Teacher → family.** Only the lesson's own teacher (not an admin, assistant or salesperson),
  from inside the lesson's room (staff app room, staff web room), one row per student of the
  lesson. The callees are that student's family logins (`familyTargets`: guardian and the
  student's own login); the first of them to answer answers for all.
- **Student → teacher.** From the lesson card of the family app and family web (`self.portal`,
  the login's own student), hidden while the teacher is in the room (`room.inRoom`). The callee
  is the lesson's teacher login.
- **Group lessons.** The teacher may ring each student's family (each counted apart). The family
  cannot ring on a group lesson (`group_lesson`), as the family side of §5 cannot act on one.
- Platform (LiveKit) lessons only: «انضم» goes straight into our room (`not_platform` otherwise).

### 9.2 Window

The lesson's own time on the server's clock: `starts_at ≤ now < ends_at`, status open, room not
ended for everyone (`room_ended_at` null). No lead and no tail, and a room opened early does not
widen it; it is not the 15-minute call window of docs/72 Part 7: before the start, §5's rings own
that time, and the call screen says «الحلقة بدأت». Outside it the answer is `outside_window`.

### 9.3 Limit and refusals

Two rings per lesson, per student, per direction. A lesson is one day, so this is the owner's
«twice a day». The database holds it: `lesson_rings` is unique on
`(lesson_id, student_id, direction, seq)` with `seq` 1 or 2, so two taps at once never make three.
The state endpoint returns `left` and the reason; a refused ring is 409 with the same code.

| Code | When | The caller sees |
|---|---|---|
| `ring_off` | `lesson_ring_call_enabled` is off | no button |
| `outside_window` | §9.2 | no button |
| `not_platform` / `group_lesson` / `no_callee` | §9.1; no login to ring | no button |
| `callee_in_room` | the callee is inside now (`entered_at` set, `left_at` null) | «في الحلقة» |
| `already_ringing` | the last ring of this pair still rings | «يرنّ الآن…» |
| `ring_limit` | both rings used | «رننت مرتين» (disabled) |

### 9.4 Push, channel and dedup

- New push kind `lesson_ring_call`: bell and push, audience guardian, also to the teacher, on by
  default in the notification rules (the switch below gates it). Subject `ring:<ringId>`, so the
  key is `lesson_ring_call:ring:<ringId>:<profile>` and a second ring is never swallowed.
- Channel `lesson_ring` only for tokens with `ring_channel`, else `default` (§5 rule); priority
  high; Expo `ttl` 30 s, so a phone that was offline never rings late. No `categoryId`: the
  `lesson_attend` buttons («لن أحضر» opens the cancel form) never ride on a ring.
- Data: `kind`, `ringId`, `lessonId`, `studentId`; ids only. Text «{name} يرنّ عليك» /
  «الحلقة جارية الآن: اضغط لتنضمّ.»; the lock screen cuts `{name}` to a first name.
- The API sends the push inside the request. The outbox drains every 5 s: too slow for 30 s.
- Web: the bell row and a web push that opens the room page. There is no call screen on the web.

### 9.5 The call screen

- **When.** (a) A ring push arrives with the app in the foreground: the foreground handler shows
  no banner, keeps the list entry and the channel's sound and buzz, and the app opens
  `/ring/<ringId>`. (b) The ring notification is tapped: the app reads `GET /me/rings/:id`; a ring
  still ringing opens the call screen, anything else opens the lesson (teacher: Today; family: the
  child's page).
- **Look.** Design C: a tall pointed gold arch, a hanging fanous with an arch window, the caller's
  initial in a circle with a soft pulse, the name, «يرنّ عليك: الحلقة بدأت» (teacher callee:
  «يرنّ عليك: ينتظرك في الحلقة»), a time chip («حلقة 7:00 م», plus the student code for the
  teacher), a wide «اسحب للانضمام» track, a smaller «رفض», «يرنّ 30 ثانية», a live dot
  «الحلقة جارية الآن» and a faint arcade of arches along the bottom. Reduced motion stops the
  pulse, swing, glow and shimmer; a screen reader or reduced motion gets a plain «انضم» button.
- **Art.** No living beings (a person is initials only), no star of any kind, no cross of any
  kind; only arch, dome, minaret with crescent finial, crescent, fanous, Mushaf on a rahl,
  arabesque, tazhib and Arabic calligraphy.
- **30 seconds, never a long ring.** `lesson_rings.expires_at` is `created_at + 30 s` on the
  database clock. The screen closes itself at `expires_at` (a UI timer from `expires_at −
  server_now`) and takes its notification out of the shade. The sound is the system sound already
  on the `lesson_ring` channel, played once, with the channel's three buzzes; the screen itself
  plays no sound and never vibrates, so silent mode and Do Not Disturb mute the ring as in §4.
- **Limits of PR 1.** On the lock screen it is the loud notification of §4, not a call; it stays in
  the shade after 30 s, and a late tap opens the lesson. iOS gets the same in-app screen.

### 9.6 «انضم» and «رفض»

- **«انضم»** sends `joined` (not awaited) and goes straight into the room: staff app
  `openRoom(lesson, direct)`, family app `enterRoom({ studentId, lessonId })`. A late answer
  (410 `ring_over`) never stops the join.
- **«رفض»** sends `declined` and closes the screen. It only stops the ring and tells the caller,
  who sees «اعتذر الآن». It never cancels, declines, confirms or moves the lesson, writes no
  proposal and leaves §5's ask and rings as they were (§2 anti-goal).

### 9.7 The caller's state (boards 1 and 4)

| State | What shows |
|---|---|
| may ring, 2 or 1 left | «رنّ على الطالب» / «رنّ على المعلم» + «بقي: مرتان» / «بقي: مرة واحدة» |
| ringing | the button disabled, «يرنّ الآن…» |
| joined | «في الطريق إلى الحلقة», then the room shows them |
| declined | chip «اعتذر الآن»; the button again if a ring is left |
| missed | chip «لا ردّ خلال 30 ثانية»; the button again if a ring is left |
| spent | «رننت مرتين» disabled + «يعود الزر في الحلقة القادمة» |
| in the room / refused | «في الحلقة» on the callee row / no button |

In the room the sheet of board 1 (student initial, name, code, chip, button, line) shows while the
teacher is alone in the room; once anyone else is inside it goes away.

### 9.8 Telling the caller

- The answer is one update of the ring row (`answer`, `answered_at`, `answered_by`) where
  `answer` is null and `expires_at` is ahead (else 410 `ring_over`). A trigger enqueues
  `lesson_ring.answered {ring_id, lesson_id}` in the same transaction (outbox; the event id is the
  md5 of kind and ring id shaped as a version 5 uuid, so a repeat is a no-op). No listener in PR 1:
  the event is the record for later readers.
- The caller's screen hears it through Supabase Realtime: `lesson_rings` joins the
  `supabase_realtime` publication, RLS lets a login read only the rings it made, and an `UPDATE` on
  its ring id makes the ring state query read again through the API (a nudge, as `wa_calls`,
  docs/28). It listens only while a ring rings. A miss writes nothing: at `expires_at` the caller
  reads the state once more and the server answers `missed`.

### 9.9 Switch

`lesson_ring_call_enabled` boolean, **default false**, group `attend` in /admin/settings and the
phone settings, audited. Off: the state says `ring_off` (no buttons anywhere) and a ring is 409.
It is independent of `lesson_attend_ring_enabled`.

### 9.10 Web parity

- Staff web room: the same sheet as board 1 inside the room while the teacher is alone, the same
  states and limits.
- Family web lesson card: «رنّ على المعلم» under «ادخل الحلقة», hidden while the teacher is in.
- A web callee gets the bell row and a web push; no call screen and no looping sound.

### 9.11 Where it lands

- Migrations: the `lesson_ring_call` push kind alone (an enum value is unusable in the
  transaction that adds it), then `lesson_rings` (RLS, grants, trigger, publication).
- `packages/shared`: routes and schemas, catalogue row, kind permissions, web path, texts;
  `packages/settings`: the switch; `packages/catalog`: the push kind and the call screen's tokens;
  `packages/client-core`: calls, query options, the caller's state map, the Realtime nudge.
- `apps/api`: module `teaching/lesson-ring` (state, ring, call view, answer), Expo fields per kind.
- Phones: the call screen in `packages/mobile-kit`, the `/ring/[id]` route, the foreground and tap
  handlers, the room sheet (staff) and the lesson card button (family). Web: the room sheet in
  `packages/web-kit`, staff web room, family web card.

## 10. Phase B mechanics (PR 2, store build)

Android only, batched into the next store build of both apps; stacked on PR 1. This 30-second cut
replaces §4's «a few seconds».

- **Library: a small local Expo module, not notifee.** Invertase archived notifee on 2026-04-07
  (`gh api repos/invertase/notifee`: `archived: true`; last release 9.1.8, December 2024, per the
  community fork's README, github.com/marcocrupi/react-native-notify-kit). That fork has one
  maintainer, and expo-notifications cannot set a full-screen intent (same README). We need five
  calls, so we own them: `packages/ring-native` (Expo Modules API, Kotlin, `platforms: android`),
  `canFullScreen()`, `openFullScreenSettings()`, `showCall()`, `cancelCall()`, `dismissKeyguard()`.
  A missing module (an older binary, Expo Go, iOS, jest) reads as null and PR 1 runs.
- **Delivery on a closed app.** The API sends phones registered with `ringNative` a data-only push
  (no title or body, priority high, `ttl` 30). The background notification task runs for a
  headless push even when the app was terminated (Expo notifications docs, `registerTaskAsync`)
  and calls `showCall`. The staff app has the task already; the family app gains
  `expo-task-manager` and its own task. If `showCall` throws, the task posts PR 1's notification
  on `lesson_ring`. Other phones keep PR 1 (`push_device_sessions.ring_native`, default false).
- **The notification.** `CATEGORY_CALL` on a new channel `lesson_call` (a channel's sound is fixed
  when the phone first makes it, so the custom sound needs a new id); a full-screen intent to the
  main activity's `/ring/<id>` (explicit, `FLAG_IMMUTABLE`, as Android 14 requires);
  `setTimeoutAfter(30 s)`, which also ends the sound; shown over the lock screen for that launch
  only (`setShowWhenLocked`, `setTurnScreenOn`); after the swipe, `requestDismissKeyguard`, then
  the room.
- **Permission.** `USE_FULL_SCREEN_INTENT` in the manifest. On Android 14+ Google Play keeps it on
  by default only for calling and alarm apps; others must ask and degrade gracefully (Android 14
  behaviour changes, «Secure full-screen intent notifications»; Play Console help 13392821).
  `NotificationManager.canUseFullScreenIntent()` is checked before each call. Once, after sign-in
  on Android 14+ without it, a sheet points to the system setting
  (`Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT`) and is never shown again. Without the
  permission the same notification goes out without the full-screen intent: a heads-up with the
  sound, whose tap opens the call screen.
- **Sound.** `lesson_call.wav`, about 28 s of a soft two-tone chime and a 2 s fade, no music and
  no voice, mono; listed in the expo-notifications plugin `sounds` (its documented way to bundle
  a channel sound). Played once by the channel; no `FLAG_INSISTENT`, no loop; usage ringtone,
  `bypassDnd` false, so silent mode and Do Not Disturb still mute it.
- **Play.** Declare full-screen intent use on Play Console App content (core function: calls, the
  lesson call). If Google does not grant it by default, the pointer and the fallback above keep
  the ring working. Both apps: family production, staff internal testing.
- **iOS** stays on phase A's notification plus PR 1's in-app screen. CallKit and VoIP pushes need
  an Apple developer account: out of scope.
- **OTA guard.** `packages/ring-native` is a workspace package with native code:
  `native-changes.mjs` must count such a dependency, and any change under its `android/`, as
  native.

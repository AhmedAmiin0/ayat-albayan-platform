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
  JS at start-up: importance MAX, default system sound played as an alarm
  (`audioAttributes.usage = AndroidAudioUsage.ALARM`), short vibration, lock-screen public,
  `bypassDnd: true`. The alarm usage plays on the alarm stream, which silent and vibrate modes do
  not mute, and Do Not Disturb's priority mode lets alarms through by default: the ring sounds
  through both, whatever `bypassDnd` says. Android fixes a channel's sound and usage the first time
  the phone creates it, so changing this later needs a new channel id. Two
  action buttons via `setNotificationCategoryAsync` (best-effort, §5). All of it is in the
  installed expo-notifications binary: ships by OTA to staff 0.9.0 / family vc13.
- **B, call-style ring (chosen second).** Full-screen over the lock screen with a custom ring
  sound of a few seconds that stops by itself (never loops). Needs a native module, a sound file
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
  vibration (≤ ~1 s pattern), never looping or insistent; no `FLAG_INSISTENT`, no repeat until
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

# 79 · Ring to join (lesson call): build plan

> Executors: build task by task, test first (rule 14). Read the design (`docs/79-lesson-call.md`)
> first: this plan argues from it. Tasks 2–6 run in parallel once Task 1 is committed.

**Goal:** during a lesson, the teacher rings a student who has not come in (and a student's family
rings a teacher who has not), at most twice a day per side; the callee's Android phone shows a call
screen over the lock screen and a swipe opens the lesson room after the unlock.

**Architecture:** the server decides everything: a pure gate (`packages/schedule`) answers whether
a ring may start (switch, lesson window, join window, presence, rings left) from `server_now`; the
DB caps the day with a unique `(student_id, direction, academy_day, seq)` key; a ring writes a
`lesson_rings` row, emits `lesson_ring.updated` through the outbox and pushes `lesson_call` to the
callee: data-only to devices that reported `call_screen`, a visible `lesson_ring`-channel push to
the rest, web push and a bell row for browsers. A data-only `lesson_call_cancel` stops every phone
on answer, decline, join, caller leave or lesson end. On the phone a headless push task hands the
ring to a local Expo module (Kotlin) that posts a CallStyle notification with a full-screen intent
to `LessonCallActivity`, a ReactActivity rendering the kit's `LessonCall` component.

**Tech:** NestJS, Supabase migrations, zod, expo-notifications + expo-task-manager, an Expo module
with a config plugin, react-native-svg + reanimated, jest-expo, vitest, Stryker.

## Global constraints

- CLAUDE.md rules 1–25: ≤ 150 lines a file of ≤ 100 chars, ≤ 50 a function, ≤ 3 params (4 per
  constructor), no `any`, no non-null assertions, no suppressions, zod at every boundary, lookup
  tables over if-chains, `@/` imports in apps, tests beside the code, comments only when they add
  value, MSA strings in `ar.json` + `en.json`, kit components and tokens only.
- Migrations only in `20261226000100`–`20261226000199`, expand-only, `lock_timeout`, a MANUAL
  ROLLBACK header, RLS on. Load `supabase-postgres-best-practices` first.
- `lesson_call_enabled` default **false**, `lesson_call_daily_max` 2, `lesson_call_ring_seconds` 30.
- No foreground service: both app.json files keep blocking `FOREGROUND_SERVICE` and
  `SYSTEM_ALERT_WINDOW`. Kotlin only in the module. No notifee, react-native-callkeep or
  expo-callkit-telecom. iOS: noop adapter (it gets the visible push).
- Never send a real push or WhatsApp in tests or by hand; fakes only.

## Review focus

1. A third ring can never start, even with two presses racing (Task 2 DB test).
2. Every gate refusal has its own code and the state answer carries `server_now` (Task 2).
3. Every path that ends a ring sends one `lesson_call_cancel` (answer, decline, join, caller
   leave, lesson end, timeout → missed), and a decline token works once (Task 2).
4. A device without `call_screen` never gets a data-only push (it would be silent) (Task 2).
5. The lock screen shows only `LessonCall`, never the router (Task 4 manifest + entry test).
6. Theme: the app's saved appearance wins over the phone's; reduce motion stops every
   animation and the screen still reads complete (Task 3).

---

### Task 1: Contracts, kinds, strings, settings (foundation)

**Files:** `packages/schedule/src/classroom/lesson-call/*` (schemas, routes, pure gate + tests),
`packages/catalog/src/enums/messaging.ts`, `packages/shared/src/notifications/*` (catalogue rows,
kind permissions, web paths, push readers), `packages/shared/src/schemas/events/events.schemas.ts`,
`packages/shared/src/people/push-tokens/push-tokens.schemas.ts`,
`packages/settings/src/domains/teaching/lesson-call.ts` (+ registry, layout, value groups),
`packages/shared/i18n/ar.json` + `en.json`, `packages/client-core/src/teaching/lesson-call/*`,
`packages/mobile-kit/src/ui/LessonCall/LessonCall.types.ts`.

**Produces:**
- `lessonCallDirectionSchema` `to_student | to_teacher`; `lessonRingStateSchema`
  `ringing | answered | declined | missed | cancelled`; `lessonCallRefusalSchema`
  `call_disabled | call_window_closed | already_in_room | daily_limit`.
- `lessonCallStateSchema` (GET): `{ server_now, can_ring, refusal, rings_left, daily_max,
  ring_seconds, last: { id, state, created_at, ended_at } | null }`; `ringStartedSchema` (POST):
  `{ ring_id, rings_left, ends_at }`; `lessonCallPushDataSchema` and `lessonCallCancelDataSchema`.
- `lessonCallGate(input): LessonCallRefusal | null` (pure; order: disabled, window, in room,
  limit) and `ringsLeft(used, max)`.
- Routes `lessonCallRoutes.{staffState, staffRing}` (`/lessons/:id/ring`, query/body `student`),
  `portalLessonCallRoutes.{state, ring}` (`/portal/students/:id/lessons/:lessonId/ring`),
  `publicLessonRingRoutes.{decline, answer}` (`/public/lesson-rings/:id/{decline,answer}`, body
  `{ token }`).
- Push kinds `lesson_call`, `lesson_call_missed`; event `lesson_ring.updated {ring_id, lesson_id}`;
  push token body `callScreen?`, `fullScreenOk?`.
- client-core `lessonCallQueryOptions`, `lessonCallCalls`, `ringButtonView(state)`.
- `LessonCallProps` (the kit screen's contract for Tasks 3 and 4).

- [ ] Failing tests: the gate's order and each refusal; `ringsLeft` never negative; schema
  round-trips; catalogue rows; settings defaults and ranges; `ringButtonView` for every state.
- [ ] Red; implement; green; mutation-test the gate (`packages/schedule` Stryker).
- [ ] Commit `feat(schedule): add the lesson call contracts, kinds and settings`.

### Task 2: DB + API

**Files:** migrations `20261226000100_lesson_call_kinds.sql`, `…0110_lesson_rings.sql`;
`apps/api/src/modules/teaching/lesson-call/*`; `apps/api/src/common/push/*` (capability flags,
call routing, `CallSignal` for the data-only cancel); `apps/api/src/modules/people/me/push/*`;
room presence and lesson end hooks.

**Consumes:** Task 1. **Produces:** the four routes; `LessonCallService.ring/state/decline/answer`;
`LessonCallEnder.onJoin/onCallerLeft/onLessonEnded`; a per-minute job marking `missed`.

- [ ] Failing tests: DB cap (seq 3 refused; two concurrent rings → exactly one more); RLS on;
  every refusal code over HTTP; staff and family permission; decline token single use (second
  use 410); answer by token; cancel sent once on answer, decline, join, caller leave, lesson end;
  timeout → `missed` + the callee's bell; capability routing (call_screen → data-only, no title,
  priority high, ttl = ring seconds; others → visible on `lesson_ring` when reported, else
  `default`); `server_now` present; event `lesson_ring.updated` enqueued per change.
- [ ] Red; implement; green; mutation-test the pure parts; commit
  `feat(api): ring the other side of a lesson and cap it at two a day`.

### Task 3: Kit call screen

**Files:** `packages/catalog/src/theme/call-screen.ts` (+ tests), `packages/mobile-kit/src/ui/
LessonCall/**` (component tree, drawings, slider, showcase, tests).

**Consumes:** `LessonCallProps`. **Produces:** `LessonCall`, `callSchemeOf(pref, phone)`.

- [ ] Failing tests: theme pick (app choice over phone); dark and light tokens; RTL and LTR from
  the locale; reduce motion renders no animated node and keeps every element; the slider answers
  by swipe, knob tap and the accessibility action `activate`; decline button role and label;
  44 px targets; the two subtitles by direction; no image of a living being (letter avatar).
- [ ] Red; implement; green; showcase states; design review (heuristic-evaluation,
  design-qa-checklist, critique-brand-consistency). Commit
  `feat(mobile-kit): add the lesson call screen`.

### Task 4: Native module and the two apps

**Files:** `packages/mobile-kit/modules/lesson-call/**` (expo-module.config.json, Kotlin, ring
sound, `plugin/app.plugin.ts`), `packages/mobile-kit/src/push/lesson-call/**` (port, native and
noop adapters, registry, headless task body, full-screen permission ask), both apps'
`index.ts`, `package.json` (`expo.autolinking.nativeModulesDir`, expo-task-manager in family),
`app.json` plugins, family foreground handler.

**Consumes:** Task 1, `LessonCall`. **Produces:** `lessonCallPort.show/cancel/canFullScreen/
openFullScreenSettings`, `defineLessonCallTask()`, `registerLessonCallRoot()`.

- [ ] Failing tests: the task shows a call for `lesson_call`, cancels for `lesson_call_cancel`,
  ignores other kinds and bad data; passes the saved appearance; dedupes by ringId; the noop
  adapter on iOS; registration sends `callScreen`/`fullScreenOk`; the plugin adds the permission,
  activity (showWhenLocked, turnScreenOn, excludeFromRecents, own taskAffinity), receiver and
  keeps the blocked permissions; family foreground lets `lesson_call` through.
- [ ] Red; implement; green; `npx expo prebuild --platform android --no-install` for both apps
  in a temp copy; commit `feat(mobile-kit): show the lesson call over the lock screen`.

### Task 5: Web ring buttons

**Files:** staff-web classroom, family-web lesson card. **Consumes:** client-core of Task 1.

- [ ] Failing tests: each label («رنّ على الطالب», «رنّ على المعلم», «جارٍ الرنين…», «رفض …
  الاتصال», «لم يُجب», «رننت مرتين اليوم»), hidden when the gate refuses for window or presence.
- [ ] Red; implement; green; commit `feat(staff-web): ring the other side of a lesson`.

### Task 6: Mobile ring buttons

**Files:** staff-mobile lesson card and room, family-mobile lesson card and chat call button.

- [ ] Same states as Task 5 with jest-expo tests; commit
  `feat(staff-mobile): ring the other side of a lesson from the phones`.

### Task 7: Ship

- [ ] Merge `origin/develop` once; affected verify (lint, typecheck, test, guards, knip, jscpd).
- [ ] Draft PR `feat(api): ring the other side to join a lesson from a lock-screen call`; body:
  behaviour → test, migrations, native files, prebuild manifest diff, owner steps.
- [ ] CI green (`gh pr checks <n> --watch`). Never merge or mark ready.

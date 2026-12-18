# 76 · Attendance ask and ring: build plan (phase A)

> Executors: build task by task, test first (rule 14); steps use checkboxes. Read the design
> (`docs/76-lesson-attend-ring.md`) first: this plan argues from it.

**Goal:** before each lesson ask the teacher and the family «will you attend?», then ring each
unanswered side once at T−10 and once at T−5, by OTA only.

**Architecture:** a pure plan decides, per minute, which side is due for which notice; a job reads
upcoming lessons in one batched query and sends through `PushService.notifyProfiles` (dedup per
profile). The Expo dispatch picks the `lesson_ring` channel only for devices that reported it.

**Tech:** NestJS job (Ticker), Supabase migration, zod schemas, expo-notifications (installed), jest /
vitest.

## Global constraints

- CLAUDE.md rules 1–25: ≤ 150 lines a file, ≤ 50 a function, ≤ 3 params, no `any`, zod at every
  boundary, lookup tables over if-chains, `@/` imports, tests beside the code, no suppressions.
- Mobile: JS only. No new native module, permission, config plugin or app.json field;
  `node tools/scripts/ci-checks/native-changes.mjs <OTA_BASELINE_SHA>` must print no native change.
- `lesson_attend_ring_enabled` default **false**; `lesson_ring_first_min` 10; `lesson_ring_second_min` 5.
- Rings: one short sound, a hard vibration (three 600 ms buzzes, ~2 s), never looping. Nothing sent at or after `starts_at`.
- Never send a real push or WhatsApp in tests or by hand; fakes only.

## Review focus

1. A lesson moved after its ask: asked and rung again at the new time (Task 4 migration test).
2. `reminder_minutes_before ≤ lesson_ring_first_min`: no ask after or with a ring (Task 2).
3. A device that never reported the ring channel never gets `channelId: 'lesson_ring'` (Task 4).
4. A lesson whose teacher has no login, or a student with no family login: the other side is still
   handled, nothing throws (Task 2).
5. A lesson cancelled or confirmed between two ticks: no further notice for that side (Task 2).

---

### Task 1: Kinds, catalogue, permissions, texts, settings

**Files:** modify `packages/catalog/src/enums/messaging.ts` (push kinds),
`packages/shared/src/notifications/catalogue/catalogue.family.ts`,
`packages/shared/src/notifications/kind-permissions.ts`, `.../web-path.ts`, `.../push-readers.ts`
(wherever `lesson_request_declined` is listed), `packages/shared/i18n/ar.json` + `en.json`,
the settings domain file holding `lesson_confirmation_required` in `packages/settings`.

**Produces:** push kinds `'lesson_attend_ask' | 'lesson_attend_ring'`; setting keys
`lesson_attend_ring_enabled: boolean`, `lesson_ring_first_min: int`, `lesson_ring_second_min: int`.

- [ ] Failing tests: `catalogue.family.test.ts` «the attend rows: bell + push, guardian, alsoTo
  teacher, default on»; kind-permissions test: both kinds allowed for teacher, guardian and student;
  settings test: defaults `false / 10 / 5`, and the schema rejects `first ≤ second` and `second < 1`.
- [ ] Run them: red.
- [ ] Add the kinds, rows (`{ ...FAMILY, key, pushKind: key, alsoTo: ['teacher'] }`), permissions,
  web paths (teacher → the teacher lesson page, family → the lesson card), MSA texts
  `{title, body}` with `{student}` and `{when}`, and the three keys.
- [ ] Green; commit `feat(shared): add the lesson attendance ask and ring kinds and settings`.

### Task 2: Pure plan

**Files:** create `apps/api/src/modules/messaging/messaging-jobs/lesson-attend/lesson-attend.plan.ts`
(+ `.types.ts`), tests in its `tests/`.

**Consumes:** `familyTargets`, `FamilyStudent` (`@/common/push/family-readers`), `PushTarget`.
**Produces:**
- `interface AttendLesson { id; starts_at; status: LessonStatus; group: boolean;
  teacher: { profile_id: string | null; tz: string } | null; teacher_confirmed_at: string | null;
  teacher_entered: boolean; family_acted: boolean;
  students: readonly (FamilyStudent & { entered: boolean })[] }`
- `type AttendTiming = { now: Date; askLeadMin: number; firstMin: number; secondMin: number }`
- `attendSlot(startsAt: string, t: AttendTiming): 'ask' | 'ring1' | 'ring2' | null`
- `attendTargets(lesson: AttendLesson, t: AttendTiming): PushTarget[]`

- [ ] Failing tests (T = 12:00, lead 60, first 10, second 5):
  - `attendSlot`: 11:00 → `'ask'`; 11:49:59 → `'ask'`; 11:50 → `'ring1'`; 11:55 → `'ring2'`;
    11:59:59 → `'ring2'`; 12:00 → `null`; 10:59 → `null`; lead 10 at 11:52 → `'ring1'` and lead 10
    never returns `'ask'`.
  - `attendTargets` at 11:50, nothing answered → teacher target `{ kind: 'lesson_attend_ring',
    subject: 'lesson:<id>:1', profileIds: [teacherProfile] }` plus one family target per login.
  - at 11:00 → kind `lesson_attend_ask`, subject `lesson:<id>`.
  - `teacher_confirmed_at` set, or `teacher_entered` → no teacher target, family targets stay.
  - status `confirmed`, or `family_acted` (any family request, even rejected) → no family
    targets, teacher target stays.
  - one student `entered` → that student's logins dropped only.
  - `group: true` → teacher only. Status not open (`isOpenLesson` false) → `[]`.
  - teacher `null` or `profile_id: null` → family targets only, no throw.
- [ ] Red; implement with a `Record<slot, { kind; suffix }>` table (rule 11); green.
- [ ] Mutation-test the plan (rule 14, Stryker config of the api).
- [ ] Commit `feat(api/messaging): plan the lesson attendance ask and rings`.

### Task 3: Repo + job

**Files:** create `lesson-attend.repo.ts`, `lesson-attend.settings.ts`, `lesson-attend.job.ts`,
`lesson-attend.module.ts`, `index.ts` in the same folder; register the module where
`family-push.module.ts` is registered.

**Consumes:** Task 2; `PushService`; `NotificationPolicy` + `reminderRules(snap).minutesBefore` as
`askLeadMin` (the existing reminder lead time).
**Produces:** `LessonAttendRepo.upcoming({ now, until }): Promise<AttendLesson[]>` (open lessons with
`starts_at` in `(now, until]`, one query with embedded teacher, students (`FAMILY_STUDENT_SELECT`),
`classroom_participants(role, entered_at, …)` and family `lesson_proposals(status)`; explicit columns,
bounded); `LessonAttendJob` (`@BackgroundJob({ name: 'lesson-attend' })`, Ticker every minute).

- [ ] Failing job tests with fakes: switch off → repo not read, nothing sent; rules unread → nothing
  sent; on → `notifyProfiles` called once per target of the plan; a repo error is logged, never
  thrown. Repo mapper test: a family proposal of ANY status (pending, approved,
  rejected, withdrawn) sets `family_acted`, a teacher proposal does not; a teacher participant
  row with `entered_at` sets `teacher_entered`.
- [ ] Red; implement; green. Add an index only if EXPLAIN in CI asks for one.
- [ ] Commit `feat(api/messaging): ask and ring both sides before a lesson`.

### Task 4: Ring channel per device, migration

**Files:** migration `packages/db/supabase/migrations/<ts>_lesson_attend_ring.sql`;
`packages/shared/src/people/push-tokens/push-tokens.schemas.ts`;
`apps/api/src/modules/people/me/push/push-tokens.ts`; `apps/api/src/common/push/dispatch/*`
(token read + `push.channels.ts`); `apps/api/src/common/push/expo/expo-push.ts`; `gen:types` in CI.

**Produces:** `pushTokenBodySchema` gains `ringChannel: z.boolean().optional()`;
`push_device_sessions.ring_channel boolean not null default false`; the delivery profile carries
`ring_tokens: string[]`; `expoMessages(tokens, text, data, ringTokens?)` (or an options object).

- [ ] Failing tests:
  - `expo-push.test.ts`: kind `lesson_attend_ring`, ring token → `channelId: 'lesson_ring'`,
    `categoryId: 'lesson_attend'`, `priority: 'high'`; non-ring token → `channelId: 'default'`;
    `lesson_attend_ask` → `'default'` + `categoryId`; other kinds unchanged (existing tests stay).
  - push-tokens test: `ringChannel: true` stores `ring_channel = true` for that token only.
  - migration test (pattern: `teacher-confirm.migration.test.ts`): `edit_lesson_time` moving a
    lesson renames `lesson_attend_ask:lesson:<id>:…` and `lesson_attend_ring:lesson:<id>:1:…`; a
    move of another lesson leaves them; the teacher clash lock still holds.
- [ ] Red; migration: add the column; `create or replace edit_lesson_time` copied from
  `20261123000200_teacher_clash_lock.sql` plus one more rename
  (`dedup_key like 'lesson_attend\_%:lesson:' || v_id::text || '%'`); load
  `supabase-postgres-best-practices` first. Channel and category by kind from lookup tables.
- [ ] Green; commit `feat(api): send the ring channel only to devices that have it`.

### Task 5: Mobile channel, category, taps

**Files:** `packages/mobile-kit/src/push/registerPush.ts` (+ a new `ring-channel.ts`),
`device-key.ts` (`putPushToken` body), `apps/staff-mobile/src/core/push/notification-route/*` and
`useNotificationHandling`, `apps/family-mobile/src/push/use-push-taps.ts`, `ar.json` button labels.

**Produces:** `RING_CHANNEL = 'lesson_ring'`, `ATTEND_CATEGORY = 'lesson_attend'`, actions
`attend_yes` / `attend_no`; `ensureRingChannel(): Promise<boolean>`.

- [ ] Failing jest-expo tests: on Android `registerPush` creates `lesson_ring` with importance MAX,
  `sound: 'default'`, `audioAttributes.usage: AndroidAudioUsage.NOTIFICATION_RINGTONE`, a
  vibration pattern of three buzzes ≥ 500 ms summing ≤ 2500 ms, `bypassDnd: false`, public lock screen; sets the category with both actions
  `opensAppToForeground: true`; sends `ringChannel: true` only when
  `getNotificationChannelAsync('lesson_ring')` is non-null. Taps: body or `attend_no` on either kind
  → the lesson screen (teacher: its cancel form for `attend_no`; family: the decline form);
  `attend_yes` → the existing confirm call, then the lesson screen.
- [ ] Red; implement; green. Run the native-changes check: no native change.
- [ ] Commit `feat(mobile-kit): add the short lesson ring channel and attend actions`.

### Task 6: Ship

- [ ] Affected-only verify, one PR into develop titled
  `feat(api): ask both sides to confirm and ring before a lesson`; body lists behaviour → test.
- [ ] CI green (`gh pr checks <n> --watch`). Do not merge: the owner's session merges.

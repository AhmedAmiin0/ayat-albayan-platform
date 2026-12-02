# 70 · Website trial booking: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A visitor books a free trial lesson on the landing site; the API picks a free, gender-allowed teacher and writes the booking through the existing `create_booking` transaction.

**Architecture:** Part A (this repo): a strict gender rule in SQL for every booking and teacher change, then a public `public/trial/*` API (phone code → proof, slots, book) behind a shared-secret guard, reusing `BookingService.book` with a null actor and a `website_trial` flag that makes `create_booking` take a per-phone lock and enforce the trial limits. Part B (`ayatalbayan` repo): TanStack Start server functions that forward to that API, and a `/book` page.

**Tech Stack:** NestJS (Fastify), Supabase Postgres (plpgsql), zod, `@ab/schedule` engine, Vitest, Playwright SQL specs; TanStack Start + Tailwind v4 on the landing site.

**Spec:** `docs/69-website-trial-booking.md` (read it first; this plan argues from it).

## Global Constraints

- Part A follows `CLAUDE.md` rules 1–25 verbatim; the ones every task hits: ≤ 150 lines per file, ≤ 100 chars per line, functions ≤ 50 lines, ≤ 3 params; zod at every boundary (primitives from `@ab/core/schemas`, contracts in `packages/shared`); imports only through a module's `index.ts`, absolute `@/…`; few `if`s (lookup tables); comments only for why; types in `x.types.ts`.
- TDD (rule 14): failing test first. Tests, lint, typecheck, Supabase and e2e run **only in GitHub Actions or a cloud session, never on the owner's PC**. Locally: write code and tests, push the branch, read CI.
- One branch `feat/website-trial-booking` off `develop`, one PR. Commit headers `<type>(<scope>): <subject>` (rule 25), owner identity, **no AI/tool mention and no `Co-Authored-By` trailer** in commits, PR title or body.
- Migrations: `packages/db/supabase/migrations/2026120200NN00_<name>.sql`, numbered in task order, `set local lock_timeout = '5s';` first, expand-only, `create or replace`.
- Trial: 45 min (`TRIAL_DEFAULT_MINUTES`), 30-min UTC grid, earliest start `server_now + 12 h`, latest `server_now + 14 days`. Proof lifetime 30 min. Max 3 students per guardian phone.
- Website slots read the **saved** `teacher_availability` rows, never `AvailabilityRepo.bookableSlots` (which turns 24/7 on).
- Part B: Node 24 (`nvm`'s `v24.15.0`), npm; shown to the owner on `http://localhost:3000` before any push.

## Review Focus

1. **A teacher in a DST zone (Cairo) and a visitor in another zone** — offered instants stay correct across the switch; pinned in Task 4.
2. **A double click or two tabs booking the same instant** — the second returns the first booking (same `clientRequestId`), not a second lesson; pinned in Task 7.
3. **A proof that expires between the code and the booking** — 401 `proof_expired`, the page goes back to the phone step; pinned in Task 5 and Task 9.
4. **A teacher with no saved weekly hours** — never offered, never picked; pinned in Task 4.
5. **A parent booking a second and third child, then a fourth** — the 3rd succeeds, the 4th is `trial_limit`; pinned in Task 7.

---

## Part A · backend (this repo)

### Task 1: strict gender rule in SQL

**Files:**
- Create: `packages/db/supabase/migrations/20261202000100_teacher_gender_rule.sql`
- Create: `e2e/tests/teaching/teacher-gender-rule.sql.spec.ts`, `e2e/support/teaching/gender-rule.ts`
- Modify: `apps/api/src/modules/teaching/booking/core/booking.repo.ts:25` (`BOOKING_RAISED`), the P0001 mapping of every `apply_lesson_changes` / `assign_student_teacher` caller listed in step 5, `packages/shared/i18n/ar.json` (error text)

**Interfaces:**
- Produces (SQL): `public.raise_gender_mismatch(p_teacher uuid, p_students uuid[], p_new_gender public.gender default null) returns void` — raises P0001 `teacher_gender_mismatch` when the teacher is `male` and any of `p_students` or `p_new_gender` is `female`; null genders pass.
- Produces (SQL): `public.booking_guards(p_booking jsonb) returns void` — called by `create_booking`; this task makes it call `raise_gender_mismatch` with `{rule,teacher_id}`, `student_ids`, `{new_student,gender}`. Task 7 adds the website check to it.
- Produces (API): 409 `teacher_gender_mismatch` from POST /booking and every teacher-change endpoint.

- [ ] **Step 1: Write the failing SQL spec** (model: `e2e/tests/teaching/teacher-clash-lock.sql.spec.ts`, `rolledBack` + `outcome`):
  - `male teacher + new female student → 'P0001 teacher_gender_mismatch'`
  - `male teacher + existing female student id → 'P0001 teacher_gender_mismatch'`
  - `female teacher + male student → 'ok'`; `male teacher + male student → 'ok'`; `male teacher + student with null gender → 'ok'`
  - `apply_lesson_changes` lesson with male `teacher_id` and a female `student_ids` entry → `'P0001 teacher_gender_mismatch'`; same for `new_rule`
  - `assign_student_teacher(female student, male teacher)` → `'P0001 teacher_gender_mismatch'`
  - an override reason does **not** bypass it (`slotBooking(t, at, 'reason')` with a female student → mismatch)
- [ ] **Step 2: Push, confirm the spec fails in CI** (`e2e` job): `function public.raise_gender_mismatch does not exist` / expected mismatch got `ok`.
- [ ] **Step 3: Write the migration.**
  1. Preflight: count live pairs — `schedule_rules` not ended and lessons with `starts_at > now()` in occupying statuses whose teacher is male and a linked student is female; if any, `raise exception` listing up to 20 `students.code` + teacher name. (The owner says none exist; this stops the deploy if that is wrong.)
  2. `raise_gender_mismatch`, `booking_guards`.
  3. `create or replace` `create_booking` copied from `20261123000200_teacher_clash_lock.sql:58`, adding `perform public.booking_guards(p_booking);` right after the `raise_teacher_clash` call (line 134), before the new-student insert.
  4. `create or replace` `apply_lesson_changes` (same file, line 358) adding the check per element of `p -> 'lessons'` and for `p -> 'new_rule'` right after `raise_teacher_clash` (line 432).
  5. `create or replace` `assign_student_teacher` (`20261029000972_assign_student_teacher.sql:12`) with the check before its update.
  `create_instant_lesson`, `pick_trial_date` and `change_course` call these, so they are covered.
- [ ] **Step 4: Map the error.** Add `'teacher_gender_mismatch'` to `BOOKING_RAISED`; map P0001 `teacher_gender_mismatch` → 409 in the callers of `apply_lesson_changes` (`scheduling/occurrences/lesson-writer.ts:68`, `booking/course-change/course-change.writer.ts:53`, `booking/trial-date/trial-date.repo.ts:91`) and `assign_student_teacher` (`sales/sales-money/teacher/sales-teacher-assign.ts:29`), each with a unit test that a raised P0001 `teacher_gender_mismatch` becomes 409. Add the Arabic error string next to `teacher_clash`'s.
- [ ] **Step 5: Push; CI green** (SQL spec, unit, lint, typecheck).
- [ ] **Step 6: Commit** `feat(db): reject a male teacher with a female student in every booking`

### Task 2: shared contracts for the public trial routes

**Files:**
- Create: `packages/shared/src/schedule/public-trial/public-trial.schemas.ts`, `public-trial.routes.ts`, `index.ts`, `tests/public-trial.schemas.test.ts`
- Modify: `packages/shared/src/index.ts` (export)

**Interfaces:**
- Produces: `publicTrialRoutes` = `{ codeStart, codeVerify, slots, book }`, all `isPublic: true`, `tags: ['public-trial']`:
  - `codeStart`: `POST /public/trial/code/start`, body `{ phone: phoneE164 }`, response `'empty'` (202)
  - `codeVerify`: `POST /public/trial/code/verify`, body `{ phone, code: /^\d{6}$/ }`, response `{ proof: string, expiresAt: string (ISO) }`
  - `slots`: `GET /public/trial/slots`, query `{ program: z.enum(PROGRAMS), gender: z.enum(GENDERS), preferFemale: z.coerce.boolean().default(false), tz: timeZone }`, response `{ server_now: string, duration_min: number, starts: string[] }` (ISO instants)
  - `book`: `POST /public/trial/book`, body `trialBookBodySchema`, response `{ starts_at: string, ends_at: string }`
- `trialBookBodySchema` = `{ proof, phone, startsAt: z.iso.datetime(), tz, clientRequestId: z.uuid(), forSelf: z.boolean(), parentName: requiredText.optional(), student: { name: requiredText, gender, age: int 3–99, program, preferFemale: boolean default false } }`, refined: `parentName` required when `!forSelf`; `preferFemale` only allowed when `student.gender === 'male'`.

- [ ] **Step 1: Failing tests:** `parentName missing with forSelf false → error at ['parentName']`; `forSelf true without parentName → ok`; `preferFemale true for a female student → error`; `code '12345' → error`; `slots query preferFemale 'true' → true`.
- [ ] **Step 2: CI shows them failing (module not found).**
- [ ] **Step 3: Implement the schemas and `defineRoute` objects** (model: `packages/shared/src/people/users/sign-in.routes.ts:13`).
- [ ] **Step 4: CI green.**
- [ ] **Step 5: Commit** `feat(shared): add the public trial booking contracts`

### Task 3: trusted caller guard and the on/off setting

**Files:**
- Create: `packages/settings/src/domains/website-booking.ts`; `apps/api/src/modules/teaching/booking/public-trial/site/site-caller.guard.ts`, `site-caller.types.ts`, `index.ts`, `tests/site-caller.guard.test.ts`
- Modify: `packages/settings/src/registry.ts:29`, `packages/settings/src/layout.ts:23`, `packages/shared/i18n/ar.json` (setting label/hint), the API env schema (add `SITE_API_SECRET: z.string().min(32)`, optional: routes answer 404 without it)

**Interfaces:**
- Produces: setting `website_booking_enabled: { type: 'bool', default: false, group: 'academy', confirm: 'simple', … }` (model: `family-login.ts:5`).
- Produces: `SiteCallerGuard implements CanActivate` — 404 when the setting is off or `SITE_API_SECRET` unset; 401 `site_caller` unless `safeEqual(req.headers['x-ab-site'], SITE_API_SECRET)`; then sets `req.visitorIp` from `x-ab-visitor-ip` (zod `z.union([z.ipv4(), z.ipv6()])`, else `req.ip`) and takes `RateLimitRepo.takeOrThrow({ buckets: [{ key: \`public-trial:ip:${visitorIp}\`, max: 60 }], windowMs: 60_000 })`.
- Produces: `visitorIp(req): string` helper exported from `public-trial/site`.

- [ ] **Step 1: Failing tests:** off setting → 404; wrong/missing secret → 401; right secret + `x-ab-visitor-ip: 203.0.113.7` → bucket key uses `203.0.113.7`; right secret + garbage IP header → falls back to `req.ip`; 61st call in a minute → 429.
- [ ] **Step 2: CI red.**
- [ ] **Step 3: Implement** (secret compare with `safeEqual` from `common/infra/crypto/safe-equal`).
- [ ] **Step 4: CI green** (also `layout.test` / registry tests).
- [ ] **Step 5: Commit** `feat(api/booking): guard the public trial routes with a site secret`

### Task 4: offered trial starts (pure engine)

**Files:**
- Create: `packages/schedule/src/engine/trial-starts/trial-starts.ts`, `trial-starts.types.ts`, `trial-fit.ts`, `index.ts`, `tests/grid.test.ts`, `tests/clashes.test.ts`, `tests/fit.test.ts`, `tests/cairo-dst.test.ts`
- Modify: `packages/schedule/src/index.ts` (export)

**Interfaces:**
- Consumes: `WeeklyRow`, `TimeRange`, `expandRow`, `subtractIntervals` from the engine.
- Produces:
  - `type TrialTeacher = { id: string; weekly: readonly WeeklyRow[]; timeOff: readonly TimeRange[]; busy: readonly TimeRange[] }`
  - `type TrialStartsInput = { teachers: readonly TrialTeacher[]; now: Date; durationMin: number; stepMin: number; leadMin: number; horizonDays: number }`
  - `type TrialStart = { startsAt: Date; teacherIds: string[] }` — `teacherIds` ordered by fewest `busy` entries in the window first, then id
  - `trialStarts(input: TrialStartsInput): TrialStart[]` — instants on the UTC grid (`epochMs % stepMin·60000 === 0`), `≥ now + leadMin`, `< now + horizonDays`, where `[s, s+duration]` lies inside one expanded weekly interval and overlaps no time off or busy range (touching edges are free)
  - `teacherFits(t: { gender: Gender; status: TeacherStatus; programs: readonly Program[]; maxStudents: number | null; load: number }, s: { gender: Gender; program: Program; preferFemale: boolean }): boolean` — active, teaches the program, `load < maxStudents` when set, female student or `preferFemale` → female teacher only

- [ ] **Step 1: Failing tests** (inline data, as the existing engine tests do):
  - grid: a Riyadh 16:00–19:00 row (13:00Z–16:00Z) → starts 13:00Z, 13:30Z, 14:00Z, 14:30Z, 15:00Z (15:30Z + 45 min would end after 16:00Z); the clash cases below use this row; a start at `now + 11h59m` is dropped, `now + 12h` kept; nothing at or after `now + 14d`
  - **no weekly rows → no starts** (Review Focus 4)
  - clashes: busy 14:00–14:45Z removes 13:30Z, 14:00Z and 14:30Z, keeps 13:00Z and 15:00Z; a busy range ending exactly at 13:00Z keeps 13:00Z (touching edges); time off over the whole day → none
  - two teachers free at 13:00Z, one with 3 busy lessons in the window → `teacherIds` lists the one with fewer first
  - **cairo-dst** (Review Focus 1): a Cairo 18:00–20:00 row offered the day before and the day after the 2026 summer-time switch — the UTC instants shift by one hour
  - fit: female student + male teacher → false; male student + female teacher → true; male student + `preferFemale` + male teacher → false; load 10, max 10 → false; max null → true; inactive → false; wrong program → false
- [ ] **Step 2: CI red.**
- [ ] **Step 3: Implement.** For each teacher: expand weekly rows over `[now+lead, now+horizon]`, subtract time off and busy, then walk grid instants whose `[s, s+d]` fits a remaining interval; merge teachers per instant.
- [ ] **Step 4: CI green; Stryker run on the new files** (rule 14: schedule logic gets mutation tests).
- [ ] **Step 5: Commit** `feat(schedule): offer trial start times across eligible teachers`

### Task 5: WhatsApp code and phone proof

**Files:**
- Create: `packages/db/supabase/migrations/20261202000200_trial_booking_codes.sql`; `apps/api/src/modules/people/sign-in/codes/trial-booking-codes.adapter.ts` (+ test); `apps/api/src/modules/teaching/booking/public-trial/proof/trial-proof.ts`, `trial-code.service.ts`, `index.ts`, `tests/trial-proof.test.ts`, `tests/trial-code.service.test.ts`
- Modify: `apps/api/src/modules/people/sign-in/sign-in.ports.ts:9-10`, `codes/codes.repo.ts:8`, `sign-in.module.ts` (provide + export under a new `TRIAL_BOOKING_CODES` symbol in `common/http/trial-booking-codes.ts`, mirroring `SHORT_LINK_CODES`)

**Interfaces:**
- Produces (SQL): `login_codes` CHECKs widened with purpose `trial_booking` and subject kind `trial_booking` (copy the four statements of `20261117130300_short_link_codes_template.sql:14-24`).
- Produces: `TrialBookingCodesAdapter` with `sendable()`, `issue(phone)`, `check({ phone, code }, now)`, `limit(step, { ip, identifier })` — subject id = uuid-shaped sha256 of `trial_booking|${phone}` (as `visitorSubjectId`).
- Produces: `signTrialProof(phone: string, now: Date, secret: string): { proof: string; expiresAt: Date }` and `verifyTrialProof(input: { proof: string; phone: string }, now: Date, secret: string): 'ok' | 'proof_expired' | 'proof_invalid'` — `signPair({ secret, context: 'trial_booking' }, { a: digest, b: digest, exp: now + 30 min })`; the secret is the one `report-session.ts` signs with.
- Produces: `TrialCodeService.start({ phone, ip }): Promise<void>` (always resolves; limits per IP and phone; logs a send failure) and `verify({ phone, code, ip }, now): Promise<{ proof: string; expiresAt: string }>` — 400 `invalid_code`.

- [ ] **Step 1: Failing tests:** proof round-trip `ok`; same proof, other phone → `proof_invalid`; at `exp + 1s` → `proof_expired` (Review Focus 3); tampered → `proof_invalid`; `start` with sending unavailable still resolves and issues nothing; `verify` with a wrong code → 400 `invalid_code`; 11th check for one phone in 15 min → 429.
- [ ] **Step 2: CI red.**
- [ ] **Step 3: Implement** (model: `ShortLinkCodesAdapter` and `GateService.start/verify`; use `sendable()`, not `available()`).
- [ ] **Step 4: CI green.**
- [ ] **Step 5: Commit** `feat(api/booking): verify a visitor's WhatsApp number for a trial`

### Task 6: slots endpoint data

**Files:**
- Create: `apps/api/src/modules/teaching/booking/public-trial/slots/public-trial.repo.ts`, `public-trial-slots.service.ts`, `public-trial.types.ts`, `index.ts`, `tests/public-trial-slots.service.test.ts`, `tests/public-trial.repo.test.ts`

**Interfaces:**
- Consumes: `trialStarts`, `teacherFits` (Task 4); `TeachersRepo.loads(ids)` through the teachers module's `index.ts`.
- Produces: `PublicTrialRepo` (the only class here injecting `DB`): `teachers(program): Promise<TeacherFact[]>` (active, `contains('programs', [program])`, columns `id, gender, status, programs, max_students`), `weekly(ids)` (from `teacher_availability`, explicit columns, `.in`), `timeOff(ids, range)`, `busy(ids, range)` (`OCCUPYING_LESSON_STATUSES`) — one query each, no loops.
- Produces: `PublicTrialSlots.offered(student: { gender; program; preferFemale }, now: Date): Promise<TrialStart[]>` and `list(query, now): Promise<{ server_now; duration_min; starts }>`.

- [ ] **Step 1: Failing tests** (repo faked): `offered` filters with `teacherFits` before reading rows (a male teacher's id is never passed to `weekly` for a female student); `list` returns ISO strings and `duration_min: 45`; the repo test asserts `weekly` reads `teacher_availability`, not `AvailabilityRepo.bookableSlots` (always-available on → still the saved rows).
- [ ] **Step 2: CI red.**
- [ ] **Step 3: Implement** with constants `TRIAL_DEFAULT_MINUTES`, `STEP_MIN = 30`, `LEAD_MIN = 720`, `HORIZON_DAYS = 14`.
- [ ] **Step 4: CI green.**
- [ ] **Step 5: Commit** `feat(api/booking): list free trial times for a visitor`

### Task 7: booking a website trial

**Files:**
- Create: `packages/db/supabase/migrations/20261202000300_lead_source_website.sql` (only `alter type public.lead_source add value if not exists 'website';`), `20261202000400_website_trial_guard.sql`; `apps/api/src/modules/teaching/booking/public-trial/book/public-trial-book.service.ts`, `trial-request.ts`, `phone-owner.repo.ts`, `index.ts`, `tests/trial-request.test.ts`, `tests/public-trial-book.service.test.ts`; `e2e/tests/teaching/website-trial-guard.sql.spec.ts`
- Modify: `packages/catalog/src/enums/index.ts:14` (`LEAD_SOURCES` + `'website'`), `packages/db/src/types.ts` (enum), `packages/shared/i18n/ar.json` (`enums.leadSource.website`); `booking/core/booking.service.ts`, `booking.writer.ts`, `booking.repo.ts`, `booking.follow-ups.ts` (`actorId: string | null`); `booking/plan/booking.planner.ts` (`PrepareOptions.websiteTrial?: true` → payload key `website_trial: true`); `BOOKING_RAISED` + `'trial_limit'`, `'trial_already_used'`

**Interfaces:**
- Consumes: `PublicTrialSlots.offered` (Task 6), `verifyTrialProof` (Task 5), `BookingService.book`, `LeadsRepo.findByPhone/insert`, `SalesAssignService.autoAssign`.
- Produces (SQL): `public.booking_guards` extended — when `(p_booking ->> 'website_trial')::boolean`: `pg_advisory_xact_lock(hashtext('website_trial:' || phone))` with phone = `{new_guardian,phone_e164}`; then for the guardian on that main phone: ≥ 3 students → P0001 `trial_limit`; a student with the same `name_normalized` as `{new_student,name_normalized}` → P0001 `trial_already_used`.
- Produces: `trialRequest(input: { body: TrialBookBody; teacherId: string; leadId: string }): BookingRequest` — `package: 'trial'`, `durationMin: 45`, `single: true`, `startsAt`, `byday`/`startTimeLocal`/`startsOn` of `startsAt` in the teacher's tz (via `@ab/time`), `tz: body.tz` on guardian and student, `contact_is_self: forSelf`, guardian name `forSelf ? student.name : parentName`, `teacher_gender_pref: preferFemale ? 'female' : null`, `source: 'website'`, `clientRequestId`.
- Produces: `PublicTrialBook.book(body, ip, now): Promise<{ starts_at; ends_at }>` — order: proof (401 `proof_expired`/`proof_invalid`) → `PhoneOwnerRepo.kind(phone)` (`'teacher' | 'staff' | 'applicant' | null`; non-null → 409 `phone_not_allowed`) → `offered` at `startsAt` (none → 409 `slot_taken`) → lead `findByPhone` ?? `insert({ phone_e164, source: 'website' })` **without `last_inbound_at`** + `autoAssign` → for each candidate `booking.book(trialRequest(...), null, { websiteTrial: true })`, on 409 `teacher_clash` try the next → none left → 409 `slot_taken`. `duplicate_student`, `trial_already_used`, `trial_limit`, `number_taken` pass through as 409.

- [ ] **Step 1: Failing tests.**
  - SQL spec: website booking for a new phone → ok; 3rd student on that phone → ok, **4th → `P0001 trial_limit`** (Review Focus 5); same name again → `P0001 trial_already_used`; two sessions booking the same phone at once → the second waits on the lock, then sees the first's student (pattern: `gate()`/`waitForLock` in `teacher-clash.ts`); without `website_trial` none of this runs.
  - `trialRequest`: Riyadh visitor, Cairo teacher, `startsAt 2026-12-05T13:00Z` → `startTimeLocal '15:00'`, `byday [6]`, `startsOn '2026-12-05'`; forSelf → guardian name = student name and `contact_is_self: true`.
  - service: expired proof → 401 before any read; teacher's phone → 409 `phone_not_allowed`; first candidate 409 `teacher_clash`, second books → result of the second; all clash → 409 `slot_taken`; an un-offered `startsAt` (past, off-grid, male teacher only) → 409 `slot_taken` with no write; a new lead is inserted with `source: 'website'` and no `last_inbound_at`; **the same body twice → `BookingService.book` replays the first booking (same `clientRequestId`), one lesson** (Review Focus 2).
- [ ] **Step 2: CI red.**
- [ ] **Step 3: Implement** the two migrations, the widened `actorId` types, `PrepareOptions.websiteTrial`, `trialRequest`, `PhoneOwnerRepo` (teachers / profiles / job applicants by `phone_e164`), the service.
- [ ] **Step 4: CI green.**
- [ ] **Step 5: Commit** `feat(api/booking): book a free trial from the website`

### Task 8: controller, module, journey e2e

**Files:**
- Create: `apps/api/src/modules/teaching/booking/public-trial/public-trial.controller.ts`, `public-trial.module.ts`, `public-trial.test-app.ts`, `tests/public-trial.http.test.ts`; `e2e/tests/public-trial.spec.ts`
- Modify: `apps/api/src/modules/teaching/booking/booking.module.ts` (import `PublicTrialModule`); `.env.example` / deploy env docs (`SITE_API_SECRET`)

**Interfaces:**
- Consumes: Tasks 2, 3, 5, 6, 7.
- Produces: `PublicTrialController` (`@Controller()`, `@UseGuards(SiteCallerGuard)`, one `@Route(publicTrialRoutes.x)` per route, `@HttpCode(202)` on `codeStart`, `visitorIp(req)` passed as `ip`).

- [ ] **Step 1: Failing tests.** HTTP (test-app like `signInApp()`): the four routes 401 without the secret; `codeStart` 202 for a known, unknown and malformed-but-E.164 phone alike; `book` body with a missing `parentName` → 400. e2e (Playwright `request`, WhatsApp stub `tools/wa-stub`): code → read it from the stub → verify → slots → book → lesson row exists with a female teacher for a female student, lead `source = 'website'` status `trial_booked`; forged requests rejected: no proof (401), proof for another phone (401), a start not offered (409), a fourth child (409).
- [ ] **Step 2: CI red.**
- [ ] **Step 3: Implement and wire.**
- [ ] **Step 4: CI fully green** (lint, typecheck, unit, coverage, e2e, all guards: `guard:queries`, `guard:packages`, `guard:baselines`, `guard:components`).
- [ ] **Step 5: Commit** `feat(api/booking): expose the public trial booking routes`; open the PR into `develop`, title `feat(api/booking): book a free trial from the website`, body listing «behaviour → test».

---

## Part B · landing site (`ayatalbayan` repo)

### Task 9: server functions to the API

**Files:**
- Create: `apps/landing-page/app/server/trial-api.ts`
- Modify: `apps/landing-page/.env.example` (`AYAT_API_URL=`, `SITE_API_SECRET=` with comments; server-only, no `VITE_`)

**Interfaces:**
- Produces (all `createServerFn` from `@tanstack/react-start`): `startTrialCode({ phone })`, `verifyTrialCode({ phone, code })` (stores the proof in an HttpOnly cookie `ab_trial_proof`, `sameSite: 'lax'`, `secure` in production, `maxAge` until `expiresAt`), `getTrialSlots({ program, gender, preferFemale, tz })`, `bookTrial(body without proof)` (reads the cookie). Each returns `{ ok: true, data } | { ok: false, code: string }` — never throws to the client; `code` is the API's error code or `'unavailable'` on a network error.
- Every call sends `x-ab-site: SITE_API_SECRET` and `x-ab-visitor-ip` from `getRequestIP({ xForwardedFor: true })` (`@tanstack/react-start/server`).

- [ ] **Step 1: Implement** (check the cookie/IP helper names against the installed `@tanstack/react-start` version with Context7 first).
- [ ] **Step 2: `npx tsc --noEmit` passes** (Node 24).
- [ ] **Step 3: Commit** `feat(landing): add server functions for trial booking`

### Task 10: `/book` page and entry points

**Files:**
- Create: `apps/landing-page/app/routes/book.tsx`; `apps/landing-page/app/components/book/{book-flow,who-step,student-step,phone-step,times-step,done-step}.tsx`
- Modify: `apps/landing-page/app/i18n/content.ts` (`book` block, ar + en), `app/seo.ts` (`buildBookHead`, indexable), `app/routes/__root.tsx:48` (head switch), `public/sitemap.xml` (`/book`, `/book?lang=en`), `app/components/hero.tsx`, `faq.tsx`, `plan-grid.tsx` (trial CTAs → `/book`, WhatsApp link kept beside)

**Interfaces:**
- Consumes: Task 9's server functions.
- Behaviour: steps who → student → phone + code → times → done. The visitor's tz is `Intl.DateTimeFormat().resolvedOptions().timeZone`; times are grouped by local day and formatted with `Intl.DateTimeFormat(lang)` in that tz. Any `{ ok: false }` shows one message plus the WhatsApp link; `proof_expired`/`proof_invalid` return to the phone step (Review Focus 3); `slot_taken` reloads the times. The done step shows the booked time and «a confirmation will reach you on WhatsApp» only as a promise, never as proof.

- [ ] **Step 1: Implement** the route and steps, reusing `@ayat/ui` (`Button`, `Card`, `Container`, `SectionHeading`) and the checkout page's layout.
- [ ] **Step 2: `npx tsc --noEmit` and `npm run build` pass.**
- [ ] **Step 3: Run `npm run dev` on Node 24** and walk both languages at phone width: with `AYAT_API_URL` unset the times step shows the WhatsApp fallback, not a crash; against a CI-deployed or cloud API the full flow books.
- [ ] **Step 4: Show the owner on `http://localhost:3000/book` and wait for the go.**
- [ ] **Step 5: Commit** `feat(landing): book a free trial lesson on the site`

## Launch checklist (owner, not code)

- Teachers' saved weekly hours checked and filled in.
- `SITE_API_SECRET` set on the API and the landing host (same value); `AYAT_API_URL` on the landing host.
- `website_booking_enabled` switched on in /admin/settings.

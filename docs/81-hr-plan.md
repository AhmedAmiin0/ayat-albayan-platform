# 81 · HR: build plan

> Build task by task, test first (rule 14). Read `docs/81-hr.md`, CLAUDE.md and the boards in
> `docs/design/hr` first. The CRM contacts part (`docs/77-crm-contacts-plan.md`,
> `apps/api/src/modules/messaging/numbers/crm`) is the pattern to copy for the gate, contracts,
> repos, clients and tests.

**Goal:** the HR module with five parts an admin can switch and configure, all off by default.

**Architecture:** one feature `people/staff` in every layer (docs/68: seven domains, no eighth); the
stand-in belongs to lessons (`teaching/lessons`). Switches and single values in `@ab/settings`
(`domains/hr`); lists the admin edits (kinds, departments, items) in their own tables. Every route
sits behind `@HrPart(part)`. `people` was full, so `people/test-accounts` became
`people/users/test-accounts`; no other existing folder moves.

**Waves:** 1 = settings, staff file, leave and its lessons. 2 = leave requests, additions and
deductions. 3 = pay run and statements. One pull request per wave.

## Global constraints

- CLAUDE.md rules 1 to 25, no exception and no suppression; no baseline entry added.
- Migrations: provisional numbers `20261231000100` to `…199`, renamed to the next free ones at the
  merge. First line `-- module: hr`. Expand only, `lock_timeout`, MANUAL ROLLBACK header, safe to run twice, RLS on with **no**
  policy for `anon` or `authenticated` on any `staff_*` table (service role only).
- All off: every existing test passes unchanged and the API route list only grows.
- Phone: JS only, no native module. The family apps are untouched.
- Invented people only in tests and docs. No notice holds a reason, a kind, an amount or a name of
  an illness.
- Every user-facing sentence with a number uses the count forms helper the repo already has.

## Folders

| Layer | Path |
|---|---|
| Settings | `packages/settings/src/domains/hr/` (`hr-parts.ts`, `hr.ts`, `hr.types.ts`, `index.ts`) |
| Rights | `packages/catalog/src/permissions/catalog.staff.ts`, new area `hr` |
| Contracts | `packages/shared/src/people/staff/{config,records,papers}`, `packages/shared/src/schedule/stand-in` |
| Pure rules | `packages/schedule/src/engine/stand-in/` |
| API | `apps/api/src/modules/people/staff/{gate,config,records,papers}`, `apps/api/src/modules/teaching/lessons/reschedule/stand-in` (`lessons` is at 12 folders) |
| Client logic | `packages/client-core/src/people/staff/{records,papers}`, `…/teaching/lessons/stand-in` |
| Web | `apps/staff-web/src/features/people/staff/{settings,records}`, `…/teaching/schedule/stand-in`; routes `/admin/hr-settings`, `/admin/staff`, `/admin/staff/$id`, `/admin/leave-lessons`, `/admin/leave-lessons/$id` |
| Phone | `apps/staff-mobile/src/account/staff`, `apps/staff-mobile/src/booking` or `calendar` for the stand-in |
| Texts | `hr.*` in `packages/shared/i18n/{ar,en}.json` |

## Wave 1 tables (`20261231000100_staff_tables.sql`)

All: `id uuid` key, `created_at`, `updated_at` (existing trigger function), `created_by` profile.

| Table | Columns | Checks |
|---|---|---|
| `staff_departments` | `name` 1..60, `leader_id` → `staff_members`, `position`, `active` | name unique ignoring case and spaces |
| `staff_members` | `teacher_id`, `profile_id`, `applicant_id` null (each unique) · `own_name` 1..120, `own_phone_e164` · `job_title` ≤ 80 · `department_id`, `manager_id` · `work_kind` employee, freelancer, volunteer, null · `started_on`, `ended_on`, `end_kind` resigned, ended_by_us, term_over, other · `version int` | own name exactly when both links are empty · not her own manager · ended_on ≥ started_on · ended_on and end_kind both or neither |
| `staff_contracts` | `member_id`, `kind` open, fixed, per_lesson, trial · `from_day`, `until_day`, `trial_until`, `notice_days` 0..365, `registered_no`, `registered_on` | fixed needs `until_day` · no two overlap for a person (gist exclusion) |
| `staff_paper_kinds` | `key` null for the academy's own, `name` 1..60, `audience` everyone, teachers, abroad · `required`, `remind_days int[]` (≤ 5, 0..365, descending), `keep_months` null 0..240, `position`, `active` | name unique · seeded: contract, identity, ijazah, health_certificate, residence with the values on the board SetPapers |
| `staff_papers` | `member_id`, `kind_id`, `path`, `mime`, `size` ≤ 10 MB, `sha256`, `valid_until`, `replaced_by`, `deleted_at` | unique (`member_id`, `sha256`) while not deleted · index `valid_until` while live |
| `staff_opens` | `member_id`, `what` paper, health, account · `subject_id`, `opened_by`, `opened_at` | insert only (trigger) |

Trigger `staff_members_one_person`: with `teacher_id` set, `profile_id` is that teacher's login or
null, and that login is on no other row; checked from both sides, also when a teacher later gets a
login. Trigger `staff_members_no_circle`: a chain of `manager_id` never comes back to its start.
Bucket `staff-papers`: private, no policy, 10 MB, jpeg, png, webp, pdf.

`…110_staff_keys.sql`: the keys for the system admin role. `…120_staff_settings.sql` only if the
settings seeder does not create the rows itself. `…130_stand_in.sql`: the log event `kept_in_leave`,
the notice kind, the narrowed student scope (§5.7), gated by the two switches.

## Wave 1 routes

| Route | Part · right |
|---|---|
| `GET /hr/settings` → `{ parts: [{ part, on, live, needs }], leave_approval, pay… }` | none · `settings.read` |
| `PUT /hr/settings/parts/:part` `{ on }` (`part` also `module`) → the whole view; 409 `hr_part_needs` | none · `settings.write` |
| `PATCH /hr/settings` (single values of §2) | none · `settings.write` |
| `GET, POST /hr/departments`, `PATCH /hr/departments/:id` | `staff_file` · `staff.read`, `staff.write` |
| `GET, POST /hr/paper-kinds`, `PATCH /hr/paper-kinds/:id` | `staff_file` · `staff.read` or `staff.papers`, `settings.write` |
| `GET /hr/staff?q&department&state&papers&cursor`, `POST /hr/staff` | `staff_file` · `staff.read`, `staff.write` |
| `GET /hr/staff/candidates`, `POST /hr/staff/import` `{ people: [{ teacher_id?, profile_id? }] }` | `staff_file` · `staff.write` |
| `GET, PATCH /hr/staff/:id` (`version` sent back; 409 `changed`) | `staff_file` · `staff.read`, `staff.write` |
| `POST /hr/staff/:id/contracts`, `PATCH /hr/staff/:id/contracts/:contractId` | the same |
| `GET /hr/staff/:id/ending`, `POST /hr/staff/:id/end`, `DELETE /hr/staff/:id/end` | `staff_file` · `staff.write` |
| `GET, POST /hr/staff/:id/papers`, `DELETE /hr/staff/:id/papers/:paperId`, `POST …/:paperId/open` → `{ url }` | `staff_file` · `staff.papers` |
| `GET /hr/me`, `GET, POST /hr/me/papers`, `POST /hr/me/papers/:paperId/open` | `staff_file` · signed-in staff with an own row (else 404) |
| `GET /teachers/:id/time-off/touched?from&to` → `{ lessons, later }` | `leave_lessons` · as today's time-off list |
| `GET /lessons/in-leave` → leaves with open lessons and the number | `leave_lessons` · `lessons.write` |
| `GET /lessons/in-leave/:timeOffId` → `coverListSchema`: rows of lesson, students, proposed teacher | the same |
| `GET /lessons/:id/stand-ins` → everyone who may teach it, in order | the same |
| `POST /lessons/:id/keep-in-leave` `{ time_off_id }` («كالمعتاد») | the same |
| `POST /lessons/:id/reschedule` [today], `scope: 'one'`, same `startsAt`, another `teacherId`; 409 `gender_rule` while the part is on | as today |
| `POST /lessons/:id/cancel` [today] | as today |

Uploads follow the expense receipts or lesson books way, whichever the storage router uses today.

## Tasks, wave 1

1. **Foundation** (first, alone): tables, bucket, keys, types, settings, contracts, builders,
   events (`staff_member.changed`, `staff_paper.changed`, `lesson.stand_in_set`, ids only), the
   pure rules (`hrPartOn`, paper state, stand-in fit and order), the api's `gate` and `config`, client-core calls, keys and query options for every route above.
2. **API staff and papers:** `staff`, `papers`, the reminder job, me routes.
3. **API stand-in:** `stand-in`, the notice, the confirmation that stays, the narrowed scope.
4. **Web settings and staff:** boards Main, SetPapers, SetDepartments, Staff, StaffFile. Tabs whose
   part is not built yet are absent.
5. **Web leave lessons and phone:** boards LeaveLessons, PhoneStandIn, PhoneAccount (rows of built
   parts only), the touched-lessons banner before a day off on web and phone.
6. **Together:** SQL specs, e2e, guards, design review, whole-branch review, CI.

## Compatibility

- No new push or notice kind until every phone reads unknown kinds: a stand-in uses
  `lesson_rescheduled` with its own words, and today's WhatsApp confirmation.
- Another part may use the cover list with a second source (a teacher under inquiry), so the
  contract, page and picker take a `source` and never know the reason.

## Review focus

1. Everything off: no new row, tab or request anywhere; every new route 404s.
2. A girl's lesson never gets a man, by proposal, by hand or by a crafted request.
3. A teacher asks for a colleague's papers, file or leave list: 404.
4. Two people decide the same lesson at once: one wins, the other reads why.
5. A person is a teacher and later gets a login that is already on another staff row: refused.
6. A fixed contract ends today in Riyadh while it is still yesterday in UTC: the academy's zone
   decides.

## Order on one page

| Needs | Before |
|---|---|
| 1 | 2, 3, 4, 5 |
| 2, 3, 4, 5 (side by side) | 6 |

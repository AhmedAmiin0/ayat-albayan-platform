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
| API | `apps/api/src/modules/people/staff/{config,records,papers}`, `apps/api/src/modules/platform/hr-gate` (the part switch alone, so that other modules load nothing else), `apps/api/src/modules/teaching/lessons/reschedule/stand-in` (`lessons` is at 12 folders) |
| Client logic | `packages/client-core/src/people/staff/{records,papers}`, `…/teaching/lessons/stand-in` |
| Web | `apps/staff-web/src/features/people/staff/{settings,records}`, `…/teaching/schedule/stand-in`; routes `/admin/settings/hr`, `/admin/staff`, `/admin/staff/$id`, `/admin/leave-lessons`, `/admin/leave-lessons/$id` |
| Phone | `apps/staff-mobile/src/account/staff` (route `more/account/papers`), `apps/staff-mobile/src/teaching/stand-in` (routes `more/leave-lessons`, `more/leave-lessons/[id]`; it imports neither `@/today` nor `@/calendar`) |
| Texts | `hr.*` in `packages/shared/i18n/{ar,en}.json` |

## Wave 1 tables (`20261231000100_staff_tables.sql`)

All: `id uuid` key, `created_at`, `updated_at` (existing trigger function), `created_by` profile.

| Table | Columns | Checks |
|---|---|---|
| `staff_departments` | `name` 1..60, `leader_id` → `staff_members`, `position`, `active` | name unique ignoring case and spaces; the row of a leader is not deleted (409 `not_empty`) |
| `staff_members` | `teacher_id`, `profile_id`, `applicant_id` null (each unique) · `own_name` 1..120, `own_phone_e164` · `job_title` ≤ 80 · `department_id`, `manager_id` · `work_kind` employee, freelancer, volunteer, null · `lives_abroad` boolean null · `started_on`, `ended_on`, `end_kind` resigned, ended_by_us, term_over, other · `version int` | own name exactly when both links are empty · both links `on delete set null` · not her own manager · ended_on ≥ started_on · ended_on and end_kind both or neither |
| `staff_contracts` | `member_id`, `kind` open, fixed, trial · `paid_by` lesson, month, null · `from_day`, `until_day`, `trial_until`, `notice_days` 0..365, `registered_no`, `registered_on` | fixed needs `until_day` · no two overlap for a person (gist exclusion) |
| `staff_paper_kinds` | `key` null for the academy's own and used by rules only, `name_ar` 1..60, `name_en` null (falls back to Arabic), `audience` everyone, teachers, abroad · `required`, `remind_days int[]` (≤ 5, 0..365, descending), `keep_months` null 0..240, `position`, `active` | `name_ar` unique · seeded in both languages: contract, identity, ijazah, health_certificate, residence with the values on the board SetPapers |
| `staff_papers` | `member_id`, `kind_id`, `contract_id` null, `title` ≤ 80 null, `path`, `mime`, `size` ≤ 10 MB, `valid_until`, `accepted_at`, `accepted_by`, `replaced_by`, `removing_at`, `deleted_at` | `path` unique · `contract_id` exactly for the kind `contract`, which has no `valid_until` (trigger) · a waiting paper replaces nothing · `removing_at`: a delete is on its way, nobody accepts it for five minutes, later only with its file still there · index `valid_until` while live |
| `staff_opens` | `member_id`, `what` paper, health, account · `subject_id`, `opened_by`, `opened_at` | insert only (trigger) |

Trigger `staff_members_one_person`: with `teacher_id` set, `profile_id` is that teacher's login or
null, and that login is on no other row; checked from both sides. A teacher who later gets a login
has it copied to the staff row; a login already on another row raises `unique_violation` (409).
Before a teacher or a login is deleted a trigger clears the link and, with the last one gone, writes
the name and phone into the row; `user_references` counts `staff_members` as a link, not history.
Function `staff_leader_of(member)` (docs/81 §4) and the trigger that keeps the chain open, on every
write of `manager_id`, `department_id` and `leader_id`, behind one lock.
Bucket `staff-papers`: private, no policy, 10 MB, jpeg, png, webp, pdf. It is in
the MinIO `init.sh`; one API test keeps `init.sh` equal to `BUCKETS`. `backup.sh` leaves it out
always, the Drive runner unless `hr_papers_backup` is on (docs/81 §6).

`…111` to `…116` (part «staff records»): a login on file that becomes a teacher keeps its one row
(`staff_teacher_link`); the view `staff_people` with `staff_page`, `staff_counts` and
`staff_paper_facts` (`staff_people`); `staff_link_problem`, `staff_candidates` and `staff_import`
(`staff_import`); `staff_end_work` and `staff_undo_end`, which also close and reopen the running
contract (`staff_end`); the outbox row and the broadcast on the private topic `hr:staff`, event
`staff_changed`, for the holders of `staff.read` or `staff.papers` (`staff_live`);
`staff_departments_read`. A leader and the person themselves get no broadcast and read again when
they open the page. The list, a person's page, the departments and the settings join it while they
are open (`connectStaffLive`).

`…140` to `…143` (part «staff papers»): `profiles_holding(key)`, the logins that hold a key, for the
notices (`holders`); `staff_paper_add` and `staff_paper_accept`, which write a paper and what it
replaces in one transaction, `staff_paper_claim` before a file is removed and `staff_paper_hide`
after it, which gives the replaced paper its place back (`staff_papers_write`); a trigger that tells `staff_paper.changed` with
ids only (`staff_papers_live`); `staff_papers_ending`, one read for the reminder job
(`staff_papers_ending`). The job runs every hour and rings from 08:00 of the academy's zone on.

`…110` (`staff_keys`): the keys for the system admin role. The settings rows come from the settings
seeder and need no migration.

`…130` to `…135` (part «leave and its lessons»): `lessons.stand_in_for`, the trigger that carries it
on when a lesson moves again, and the event of a new stand-in (`stand_in`); `apply_lesson_changes`
with `stand_in_for` and `keep_confirmed` per new lesson, the second only at the same start and when
this call closes the confirmed row (`stand_in_apply`); `leaves_with_open_lessons`,
`taught_teachers` and `keep_lesson_in_leave` («كالمعتاد», a line of `audit_log`, `kept_in_leave`,
with the start and the days it was given for) (`leaves_with_open_lessons`); `teacher_student_ids`
and a stricter list for `teacher_thread_phones` (§5.10), as today while the part is off
(`stand_in_scope`); `lessons_undecided_in_leave` for the outcome job and the decisions,
`lesson_at_same_hour` for a link or a «yes» sent before the change (`stand_in_open`); no client
grant on `teacher_time_off`, because the API reads and writes it (`days_off_through_api`).

## Wave 1 routes

| Route | Part · right |
|---|---|
| `GET /hr/settings` → `{ parts: [{ part, on, live, needs }], leave_approval, pay… }` | none · `settings.read` |
| `PUT /hr/settings/parts/:part` `{ on }` (`part` also `module`) → the whole view; 409 `hr_part_not_built`, `hr_part_needs` | none · `settings.write` |
| `PATCH /hr/settings` (single values of §2) | none · `settings.write` |
| `GET, POST /hr/departments`, `PATCH /hr/departments/:id` | `staff_file` · read: `staff.read` or `settings.read`; write: `staff.write` |
| `GET, POST /hr/paper-kinds`, `PATCH /hr/paper-kinds/:id` | `staff_file` · read: `staff.read`, `staff.papers` or `settings.read`; write: `settings.write` |
| `GET /hr/staff?q&department&state&papers&cursor` with the counts of the quick chips, `POST /hr/staff` | `staff_file` · read: `staff.read`, `staff.papers` or the person's leader, fields cut (docs/81 §4); write: `staff.write` |
| `GET /hr/staff/candidates` (`phone_tail?`: the last four digits of the account's number, null when it has none; `same_name_file?` `{ id, name }`: a file without an account under the same name), `POST /hr/staff/import` `{ people: [{ teacher_id?, profile_id? }] }` | `staff_file` · `staff.write` |
| `GET, PATCH, DELETE /hr/staff/:id` (`version` sent back; 409 `changed`; delete only an empty row, else 409 `not_empty`) | the same; another login for the row: `staff.papers` too |
| `POST /hr/staff/:id/contracts`, `PATCH /hr/staff/:id/contracts/:contractId`; 409 `contract_overlap` | `staff_file` · `staff.write` |
| `GET /hr/staff/:id/ending`, `POST /hr/staff/:id/end`, `DELETE /hr/staff/:id/end?version` (`version` sent back with both; 409 `changed`) | `staff_file` · `staff.write` |
| `POST /hr/staff/:id/papers/upload-url` → signed slot, `GET, POST /hr/staff/:id/papers`, `POST …/:paperId/accept` `{ valid_until?, replaces? }`, `DELETE /hr/staff/:id/papers/:paperId?seen=waiting\|accepted` (409 `paper_not_waiting`), `POST …/:paperId/open` → `{ url }` | `staff_file` · `staff.papers` |
| `GET /hr/me`, `POST /hr/me/papers/upload-url`, `GET, POST /hr/me/papers` → `{ papers, kinds }`, `POST /hr/me/papers/:paperId/open` | `staff_file` · signed-in staff with an own row (else 404) |
| `GET /teachers/:id/time-off/touched?from&to` → `{ lessons, later, stand_ins }` | `leave_lessons` · as today's time-off list (`OwnTeacherGuard`) |
| `GET /lessons/in-leave` → leaves with open lessons and the number | `leave_lessons` · `lessons.write` |
| `GET /lessons/in-leave/:timeOffId` → `coverListSchema`: rows of the whole lesson view today's move sheet needs, students, asked time, proposed teacher, who is told | the same |
| `GET /lessons/:id/stand-ins` → everyone who may teach it, the regular teacher first; lessons that day and that week | the same |
| `POST /lessons/:id/keep-in-leave` `{ time_off_id, expected_starts_at? }` («كالمعتاد») | the same |
| `POST /lessons/:id/reschedule` [today], `scope: 'one'`, same `startsAt`, another `teacherId`; the refusals of docs/81 §5.6 while the part is on | as today |
| `POST /lessons/:id/cancel` [today] | as today |

Uploads: signed slot, then the record with its path (the lesson-resources flow); the kind of file is
read from its first bytes with `file-sniff.ts`, and a refused file is removed at once. The switches
are public settings (`form: false`, `patch: false`), the values of §2 are not.

## Tasks, wave 1

1. **Foundation** (first, alone): tables, bucket, keys, types, settings, contracts, builders,
   events (`staff_member.changed`, `staff_paper.changed`, `lesson.stand_in_set`, ids only), the
   pure rules (`hrPartOn`, paper state, stand-in fit and order), the api's `hr-gate` and `config`, client-core calls, keys and query options for every route above.
2. **API staff and papers:** `staff`, `papers`, the reminder job, me routes.
3. **API stand-in:** `stand-in`, the notice, the confirmation that stays, the narrowed scope.
4. **Web settings and staff:** boards Main, SetPapers, SetDepartments, Staff, StaffFile, with nav,
   access and route tree in the first commit. Tabs whose part is not built yet and the two pay rows
   of the contract card are absent. The paper dialogs: kind, new, accept, end of work, add existing.
5. **Web leave lessons and phone:** boards LeaveLessons, PhoneStandIn, PhoneAccount (rows of built
   parts only). Ways in: a line with the number on the teachers page, the leave row itself, and the
   phone's «المزيد». The touched-lessons banner sits in the web form of days off; the phone has no
   such form before leave requests (wave 2). The phone keeps no copy of a paper it
   opens; the file somebody picks to send is the picker's own temporary copy.
   A leader's own view («فريقي») comes with leave requests in wave 2; until then only the server
   answers a leader.
6. **Together:** SQL specs, e2e, guards, design review, whole-branch review, CI.

## Compatibility

- No new push or notice kind until every phone reads unknown kinds. A stand-in goes out as
  `lesson_rescheduled` and the first teacher's as `lesson_cancelled`, both with their own title and
  body; papers go out as `meeting_invite` with `data.open = 'staff_papers'` (the way course notices
  open a course). The push event gets one optional `wording` with slots, also for the lock screen.
- The family's WhatsApp for a stand-in is always today's booking confirmation; the teacher's name
  stands in its free second field, so no new text needs Meta's approval in wave 1.
- Another part may use the cover list with a second source (a teacher under inquiry), so the
  contract, page and picker take a `source` and never know the reason.

## Review focus

1. Everything off: no new row, tab or request anywhere; every new route 404s.
2. A girl's lesson never gets a man as a stand-in, by proposal, by hand or by a crafted request.
   Booking and lasting changes follow today's rules.
3. A teacher asks for a colleague's papers or file: 404; for their leave list 403, as today.
4. Two people decide the same lesson at once: one wins, the other reads why.
5. A person is a teacher and later gets a login that is already on another staff row: refused with
   409, and signing in never fails with 500.
6. A fixed contract ends today in Riyadh while it is still yesterday in UTC: the academy's zone
   decides.
7. A girl goes to a stand-in and back to her own male teacher: allowed; another man: refused.
8. A deleted paper is on no disk of ours; an expired waiting paper silences no reminder.

## Order on one page

| Needs | Before |
|---|---|
| 1 | 2, 3, 4, 5 |
| 2, 3, 4, 5 (side by side) | 6 |

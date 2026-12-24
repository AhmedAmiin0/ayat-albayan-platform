# Build brief: broadcasts (phase 6, «البث»)

Working paper of `feat/crm-broadcasts`. The last commit of the branch deletes this file and
`docs/crm-broadcasts-notes/`.

## Step 0, before anything else

- Phase 5 Part A (the board, PR #1663) and Part B (deals, PR #1664) must both be on
  `origin/develop`: `docs/77-crm-pipeline-plan.md`, migrations `20261230000100` to `…170`, and
  `crm_contacts_merge` / `crm_contact_absorb` with deals in `…170_contact_deals.sql`. If either is
  missing, STOP: push nothing, open no PR, and say so.
- `git fetch origin develop feat/crm-broadcasts`, check out `feat/crm-broadcasts`, merge
  `origin/develop` (merge, never rebase or force-push).
- Run `git config --global user.name 'Ahmed Amin'` and `git config --global user.email
  '86498649+AhmedAmiin0@users.noreply.github.com'` before every commit; check
  `git log -1 --format='%an <%ae> | %cn <%ce>'` after it. No tool, assistant or model name in
  commits, files, branches or the PR.

## First commit: correct the plan to the code

`docs/77-crm-broadcasts-plan.md` was written on develop `0412b9fd` with phase 5 read from its
branches. Before any code, open every path, function, column, key, component and line number it
names, on the merged develop, and fix the plan where the code differs (the code wins; say what
changed in the PR). Above all confirm:

- `crm_inbox_status_follow`'s newest body (still `20261229000140` when the plan was written).
- `crm_inbox_scope` / `crm_inbox_holds` signatures; `crm_contacts_tag`'s per-row event helper.
- `MessageSender.kick({ lane })` and `PaymentHolds.lift` / `HoldPlace` can be injected into the
  feeder (it runs in the worker, where the hold lives; plan rule 9).
- The lock orders of `crm_contacts_merge`, the thread-summary trigger and the sender's claim (row
  first, then 850 in the trigger), so own `messages` rows are taken `skip locked` (plan rule 4).
- `NEVER_LANDING` and the AdminNav link counts as phase 5 left them.
- Folder counts of every folder the plan adds to (platform map §14, measured again).

Commit `docs(repo): correct the broadcasts plan to the merged code`. Push, then open ONE DRAFT PR
into develop titled `feat(repo): add crm broadcasts`. Push after every task.

## Read first

The plan (all of it), `docs/crm-broadcasts-notes/*.md` (code maps, read on `0412b9fd`), docs/77
§3–§8 and §11, `docs/77-crm-pipeline-plan.md` (form, lock and audit patterns),
`docs/77-crm-contacts-plan.md` («One lock order for a chat», «The outbox»), the boards
`docs/design/crm/Broadcast*.dc.html`, `Nav`, `Contacts`, `CrmSections`, and CLAUDE.md.
Where this brief and the plan differ, THIS BRIEF WINS; the first commit makes them agree.

## Rules that bind every task (CLAUDE.md, repeated)

1. Files ≤ 150 lines of ≤ 100 characters; functions ≤ 50 lines; ≤ 3 parameters (4 per
   constructor); one component per folder with `Name.tsx`, `Name.types.ts`, `use-name.ts`,
   `index.ts`; repos are the only place with `DB`; no `*queries.ts`.
2. Strict TypeScript, no `any`, no non-null assertion, no suppression of any kind; zod at every
   boundary; lookup tables over if chains; kits and tokens only; keys from factories; events, not
   polling; server time for every business decision.
3. Test first, red then green, failure paths and edges; ≥ 90 % lines / 80 % branches on changed
   logic; Stryker on the pure files (hours, room, cap, outcome map, stop rule, schemas).
4. Expand only. Migrations `20261231000100` to `…199`, each with `lock_timeout`, a MANUAL
   ROLLBACK header, `revoke all` on every function, empty `search_path`, safe to run twice. Load
   **supabase-postgres-best-practices** before writing any SQL, and again before the SQL review.

## What the code must never do (stop and ask in the PR if a task seems to need it)

- Read, count, release, retry, expire or change any `messages` row that is not one of a
  broadcast's own message ids (the three exceptions in the plan's «Data» aside). The held
  `renewal_due` rows stay exactly as they are; prove it with `queueRenewal` in the SQL specs.
- Write `message_templates` or `message_template_numbers`, or change the template sync.
- Put a broadcast `uncertain` row, or an `expired` row with `attempts > 0`, back in any queue.
- Insert more than 5 broadcast rows into `messages` at once, or an unstamped one; take the phone
  locks in any order but the plan's rule 4.
- Treat an audience that does not parse as «everyone».
- Add a trigger on `messages` (the opt-out is written from the API, plan rule 11).
- Send anything in a test except to the fake stub. Turn on no switch outside a spec, and turn it
  off again in `afterEach`.
- Write a real name, a phone number, a balance or any figure of the academy's customers into code,
  tests, fixtures, words, boards or the PR. Builders and specs use made-up names.

## Order

Tasks 2 to 9 of the plan, in that order. Each task ends with its tests green and a push.

1. DB (Task 2). Write the migration text tests and the SQL specs first, and list each SQL spec
   under `developOnly` in `e2e/areas.json` in the same task (the areas guard fails it
   otherwise). Start a full CI run by hand after this task
   (`gh workflow run ci.yml --ref feat/crm-broadcasts`, then
   `gh run list --workflow=ci.yml --branch feat/crm-broadcasts` and `gh run watch <id>`): a draft
   PR skips the SQL and browser specs, the hand run does not. Fix what is red before Task 3.
2. Shared (Task 3), then settings (Task 4).
3. API and job (Task 5). The job test copies `crm-contact-import.job.test.ts`; the off test copies
   `crm-contacts-off.http.test.ts` and lists every route.
4. Client core (Task 6).
5. Web (Task 7), then phone (Task 8). You may split web and phone across helpers in worktrees of
   the repo's ignored worktrees folder; you own integration and remove the worktrees.
6. Ship (Task 9): wa-stub credits mode, browser specs, `e2e/areas.json`, scroll areas, pictures.

If the phone cannot be finished green, leave it out with a revert commit, keep web complete, and
say exactly what is missing. Never leave half a task in the PR.

## Reviews

- **SQL:** after Task 2 and before the last push, read every new function against
  supabase-postgres-best-practices: lock order (feed lock 852 → broadcast row → recipients `skip
  locked` → own `messages` rows `skip locked` before an update → every phone lock 850 in
  `hashtext` order → the message write), no lock taken in another order by any new function, a
  merge, a pause and a sender claim beside a feed without 40P01, `skip locked` only on recipients
  and own message rows, indexes used by EXPLAIN, RLS on with no policy, nothing callable by `anon`
  or `authenticated`.
- **Design:** every new screen, web and phone, gets **heuristic-evaluation**,
  **design-qa-checklist** and **critique-brand-consistency** (skills in `.claude/skills/`). Fix
  what they find or refuse it in the PR with the reason.
- **Room for the content:** one title row and one control row on a computer, one control row under
  the header on a phone; one list per page; one scroll area; steps instead of a long page; one
  line or the stacked bar instead of blocks of numbers.
- **Cut text:** every new row, card, dialog and sheet gets a browser check at 1280 and 390 px, in
  Arabic and English, with a 60-character name (`probeCuts`, phase 5's
  `e2e/support/sales/crm-pipeline/layout.ts`): no time, count or button label cut.

## Verify before every push

`pnpm lint`, `pnpm turbo typecheck --filter=...[origin/develop]` and the tests of the folders you
changed (plus `packages/db`, `tools/scripts`); CI runs the full suites. Read CI's `lint`, `guards`
and `refactor` jobs after each task. Before the last push run `node tools/scripts/ci-checks/
folder-cap.mjs --strict`, the e2e-areas guard and guard:components, units, shared-types, escapes,
comment-language, expand-only, scroll, queries, ownership, tsconfig and knip. A moved file keeps
its `refactor/guards/*.json` line at the new path. Phone is JS only (OTA): no native module,
permission or app.json field; paste `node tools/scripts/ci-checks/native-changes.mjs` in the PR.

## Pictures

Save full-page pictures of each new web screen at 1280 and 390 px, Arabic and English, light and
dark, to `e2e/screenshots/crm-broadcasts/` from the layout spec, including: the list (with a
stopped row), each wizard step, the confirm dialog, the report sending, the report stopped for an
empty balance, the report finished with failures, counts only, and the off page. If a browser can
run in the session, serve the web app with `page.route` fixtures and look at them before the PR is
marked ready; if not, say so in the PR. Phone: screenshots from the jest-expo snapshots are not
pictures; say which phone screens were seen and how.

## The PR body

- What it builds, in five lines, and the link to the plan; requirement IDs: docs/77 §11 item 6,
  R-MSG-01, R-MSG-04, R-MSG-05, R-NFR-01.
- A role × capability table (admin, custom admin-based with and without `inbox.read`, sales,
  teacher, assistant) and the native-changes output.
- «behaviour → test», one line each, grouped by Review focus 1–9 of the plan.
- The staff-reply bound (about 8 s more; about 2.5 min once if the provider stops answering):
  numbers and the test of the room.
- The empty balance walk: what the owner sees, what they do, what goes out after a top-up.
- Specs «not run yet» if the hand run could not be started.
- Every place where the code made the plan change, and every finding a review refused, with why.
- New package edges: none expected; if one appears, its reason.
- The settings, the stub control and the migrations, with their rollback notes.
- The owner's switch-on steps: enter the do-not-message people, check that the picker shows the
  two marketing templates (if not, their stored category is not `marketing`: say so and stop),
  send a test, then start.

## Last commit

`chore(repo): remove the broadcasts working notes`: delete `docs/crm-broadcasts-notes/` and this
brief. Then the PR's own checks and a hand-started full run must both be green on that commit. Do
not merge, label or mark the PR ready.

## Rules

- Never push to develop; never merge, close, label, retarget or mark the PR ready; never edit
  `.github/`.
- Never touch production, Supabase projects, the old CRM or its database, secrets, the server, EAS
  or the stores. Never send WhatsApp, email or push by any means, and use no notification tool.
- Someone else may push to this branch: fetch before every push and merge, never reset.
- End with 3 lines: PR number, CI state, anything left.

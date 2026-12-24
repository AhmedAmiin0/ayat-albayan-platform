# Map «platform»: how a CRM section is built here (for phase 6, Broadcasts)

Read on develop at `0412b9fdff`. `[P5]` = `origin/feat/crm-deals`, not on develop yet; it may change.
`mig/` = `packages/db/supabase/migrations/`. `C/` = `apps/api/src/modules/messaging/numbers/crm/`.
Nothing was run: every claim comes from reading code.

## 1. Short verdict

- The switch, its words, its settings row and the permission key already exist. No new key is needed to gate the section.
- Everything else is missing: tables, contracts, routes, events, job, screens, menu entry, specs.
- The nearest pattern is the CSV import of phase 3: wizard, preview = run, 202 run, resumable job, one «finished» event.

## 2. The switch `crm_broadcasts_enabled` (complete)

- Section list and key: `packages/settings/src/domains/crm/crm-sections.ts:9`, `:24`, `:38`; test helper `crmSectionOn` `:51-52`.
- Definition (public, bool, default off): `packages/settings/src/domains/crm/crm.ts:9-14`, `:20`.
- Owner and group: `packages/settings/src/ownership.ts:50`; `packages/settings/src/value-groups/value-groups.ts:63`.
- Needs no channel account: `packages/shared/src/messaging/chat/crm/sections/crm-sections.ts:20`.
- Words: `packages/shared/i18n/ar.json:11525-11529`, `en.json:11519-11523`. The `extra` text says «حد يومي: 500 رسالة». It is static text; no setting stands behind it. A web test pins that text: `apps/staff-web/src/features/platform/settings/pages/CrmSectionsPage/tests/CrmSectionsPage.test.tsx:32`.
- The write goes through `PUT /admin/crm/sections/:section` and leaves an audit row: `C/sections/crm-sections.service.ts:34-48`.
- API gate: `CrmSectionGate.on / assertOn` answers 404 `crm_section_off` (`C/gate/crm-gate.ts:12-23`); the decorator is `@CrmSection('broadcasts')` (`C/gate/crm-section.guard.ts:23-36`).
- Jobs ask `gate.on(...)` first and return (`C/contacts/import/crm-contact-import.job.ts:51`).
- Web asks `crmSectionOn(usePublicConfig(), ...)` (`apps/staff-web/src/features/messaging/contacts/api/use-contacts-on.ts`); phone does the same (`apps/staff-mobile/src/inbox/leads/crm/contacts/use-contacts-access.ts:12`).
- On develop no SQL function reads a CRM switch. Keep it so: gate in the API and the job. [P5] added the first SQL reader and had to touch two pinned lists (section 11).

## 3. The key `broadcast.send` (exists, unused)

- Catalogue: `packages/catalog/src/permissions/catalog.crm.ts:26`, granted to admin only. 23 keys are pinned in `packages/catalog/src/permissions/tests/catalog.crm.test.ts:10`.
- Seed for the system admin role: `mig/20261222000140_crm_permissions.sql:71`. Custom roles got only the write-in-chat keys there, never this one.
- Words: `packages/shared/i18n/ar.json:7343`, `en.json:7343`.
- Used by no route, no menu item, no `ADMIN_PAGES` row, no phone screen. A phone comment says so: `apps/staff-mobile/src/inbox/leads/crm/contacts/ContactsScreen/BulkBar/bulk-actions.ts:13`.
- It is the only broadcast key. There is no separate read key, so list, report, create and send all sit behind it.
- Reusing another section's key on a new route breaks pinned lists, for example `inbox.lists`: `apps/api/src/common/auth/parity/permissions.parity.test.ts:86-88`.

## 4. Contracts in `packages/shared`

- Folder pattern: `packages/shared/src/messaging/chat/crm/<section>/` with `x.schemas.ts` and `x.routes.ts`, exported by `packages/shared/src/messaging/chat/crm/index.ts`.
- One route is `defineRoute({ method, path, params, query, body, response, permissions, tags })`. The import wizard is the closest example: `.../contacts/contracts/crm-contacts-catalog.routes.ts:98-139` (upload 201, preview PUT, run 202, one GET, file GET).
- Path params need their own schema, as `crmImportParamsSchema` at `:120`.
- Builders for tests go to `packages/shared/src/testing/messaging/crm-<section>/` plus `testing/messaging/index.ts`.
- Pure rules (audience, exclusions, state machine, cap) live here too, so the preview and the run use the same code. Add them to the mutate list `packages/shared/stryker.config.mjs`.
- Snapshots of the API, both committed: `apps/api/src/route-map/contracts.snap.json` (`contracts.test.ts:6-11`) and `apps/api/src/route-map/routes.snap.txt` (form at `:440-441`: method, path, access, guards, code, handler).

## 5. API module shape

- Model: `C/contacts/` = `access/ store/ import/ list/ bulk/ ... tests/`; the root module only imports feature modules (`crm-contacts.module.ts:11-22`).
- One class decorator per section: `applyDecorators(ApiBearerAuth(), CrmSection('contacts'), Controller())` (`C/contacts/access/crm-contacts-controller.ts:6-7`).
- Handlers use `@Route(routes.x)`, `@RouteInput()`, `@CurrentUser()`; a run route adds `@HttpCode(202)` (`C/contacts/import/crm-import.controller.ts:45-52`).
- Repos sit in `store/`, are the only place with `DB`, and are named `XRepo`.
- Export the module from `apps/api/src/modules/messaging/numbers/index.ts` and register it in `apps/api/src/app.module.ts:136`. That file is exactly 150 lines, the cap. Join it to the spread array on `:136`; add no new line. [P5] also folds arrays there.
- A big upload needs a body limit in `main.ts`. Broadcasts need none if the audience is a filter or a list of ids.
- Fakes for http tests: `C/contacts/tests/crm-contacts.fakes.ts` (`crmContactsApp`, `switches`, `USERS`).
- Off test to copy: `C/contacts/tests/crm-contacts-off.http.test.ts:8-60` lists every route, expects 404 and no repo call.

## 6. Migrations

- Phase 6 uses `20261231000100-199` (facts.md). Last on develop: `20261229000620`. [P5] uses `20261230000100-170`.
- Header form: what and why, `Idempotent.`, `MANUAL ROLLBACK`, `set local lock_timeout = '5s'` (example `mig/20261229000120_contact_ensure.sql:1-30`).
- Tests of the text: [P5] `apps/api/src/common/db/migration-rules.test-util.ts:7-38` checks lock timeout, rollback, no drop or rename, `revoke all` on every function, empty `search_path` on every definer, no phone in a warning, nothing to anon. Call `describeMigrationRules([...])` for each new file.
- Catalogue check over the real database: every new table needs RLS, and no new definer may be callable by anon or a signed-in user (`e2e/support/platform/rls-catalogue.ts:9-16`, allow-lists in `rls-allow.ts`; a new entry needs the owner's go).
- Guard `expand-only` refuses drop, rename, retype, `not null` without default, and a function signature dropped without being made again in the same file (`tools/scripts/ci-checks/deploy/expand-only/`).
- `packages/db/src/types.ts` is committed. It is generated against a local stack (`packages/db/package.json:12`), which must not run on the owner's PC, so earlier phases edited it with the migration.
- An index per filter, proven by an explain spec (section 12).

## 7. Domain events and the outbox

How: a SQL write calls `enqueue_domain_event(kind, payload, id)` in its own transaction (`mig/20261123000100_domain_events_outbox.sql:43-51`). A known id is a no-op, so the id is the dedup key. The import builds it with md5 of its id and start time (`mig/20261229000170_contact_import_apply.sql:265-267`).

Delivery: every 5 s, batches of 25, up to 40 batches a tick, a claim goes stale after 5 min (`apps/api/src/common/infra/domain-events/outbox/event-transport.outbox.adapter.ts:22-31`). A handler can run twice, so it must be idempotent.

| A broadcast needs | Exists? | Evidence |
|---|---|---|
| a broadcast started, paused, resumed, finished | no | no `broadcast.*` kind in `packages/shared/src/schemas/events/events.schemas.ts:40-63` |
| a message was sent, delivered, read or failed | no event | same list; `C/inbox/jobs/inbox-auto-assign.job.ts:13` notes that no message event exists. The only live signal is the statement trigger that tells the inbox a chat changed (`mig/20261028000860_inbox_realtime.sql:76-79`) |
| a person replied | no event | same |
| a person was tagged | `contact.tag_added`, one per real add | `events.schemas.ts:58`; `mig/20261229000160_contact_writes.sql:59` |
| a bulk contact job ended | `contact.import_finished` (model to copy) | `events.schemas.ts:61` |
| a person's contact merged or changed | `contact.merged`, `contact.updated` | `events.schemas.ts:57-60` |

- Smallest set to add: one kind such as `broadcast.updated { broadcast_id }`, told on a state change and at the end of a batch. Payloads are `strictObject` and hold ids only (`events.schemas.ts:10`).
- Never one event per recipient. The import silenced `contact.updated` for this reason (`mig/20261229000120_contact_ensure.sql:36-39`).
- Tagging the audience with its group tells one `contact.tag_added` per person. The quiet setting does not cover tags, and the contacts plan kept it that way on purpose (`docs/77-crm-contacts-plan.md`, «The outbox»). At 40 x 25 a tick this is fine for about 1,400 people, but the open apps get one live message each.
- A new kind must be added to: the catalogue; `apps/api/src/common/infra/domain-events/event-handlers.ts:23-46` (it does not compile without it); the ordered list in `packages/shared/src/schemas/events/events.lesson-flow.test.ts:37-61`; a new `events.broadcasts.test.ts`.
- A listener registers in `onModuleInit` (`C/inbox/notes/inbox-mention.listener.ts:20-46`).

## 8. Live updates

- SQL tells the outbox and `realtime.send` together, on the private topic `inbox:staff`, with the event name `crm_contacts_changed` or `crm_inbox_changed` (`mig/20261229000120_contact_ensure.sql:32-45`, `mig/20261227000140_inbox_writes.sql:70-79`). When realtime is absent it only writes the outbox.
- [P5] sends its new kinds under `crm_inbox_changed` (`mig/20261230000110_lead_status_event.sql:22-24`), so no new name was needed.
- The client listens to those two names only: `packages/client-core/src/messaging/inbox/live-connect/live-connect.ts:51-55`. Reuse one of them; a third name means an edit there and a new app build for phones to hear it.
- The one place an event lands: `packages/client-core/src/messaging/templates/crm/inbox/glue/crm-inbox-refresh.ts:18-26`. Each section has its own map from kind to query keys (`.../crm/contacts/crm-contacts-live.ts:47-60`). Add `.../crm/broadcasts/crm-broadcasts-live.ts` and call it there. Also add the section's root key to the «joined again» branch (`:22-23`), or a reconnect leaves the report stale.
- [P5] renames the throttle to `glue/crm-live-batch.ts` (`refreshCrmBatch`). Bursts are held to one refresh per `LIVE_LIST_THROTTLE_MS`.
- An installed phone ignores a kind it does not know (`crm-inbox-live.ts:46-51`).
- Audience of the topic: a person whose role holds `inbox.read` and is admin or sales (`mig/20261028000860_inbox_realtime.sql:81-93`). Web joins only with `can('inbox.read')` (`apps/staff-web/src/components/shell/nav/SectionShells/SectionShells.tsx:35`). So sales receive the ids of a broadcast (harmless), and a custom role with `broadcast.send` but no `inbox.read` receives nothing live.
- So the report must also be right without live: read it fresh on open (`refetchOnMount: 'always'`, `apps/staff-web/src/features/messaging/contacts/import/ImportPage/use-import-page.ts:22-26`).
- Client files per section: `crm-x.keys.ts`, `-api.ts`, `.query-options.ts` (stale 30 s, `crm-contacts.query-options.ts:21`), `.mutations.ts`, `-errors.ts`, exported through `templates/crm/index.ts` and `templates/index.ts`.
- A route that answers slowly must be listed in `packages/client-core/src/core/http/timeouts.ts:35-47`. The default write limit is 30 s (`:24`).

## 9. Long jobs: how they run, resume and are tested

- Model: `C/contacts/import/crm-contact-import.job.ts:16-72`. `@BackgroundJob({ name, kick })`, a `TickerJob`, first run after 60 s, then every 5 min, `timer: 'kick'`.
- Where it runs: only where `APP_ROLE` runs jobs, under the worker lease. In an `api` process the kick is sent to the worker (`apps/api/src/config/role/background-job/background-job.ts:62-78`). The kick never throws; with no worker it waits for the timer (`apps/api/src/config/role/worker-kick.ts:58-71`). A name used twice throws at boot (`background-job.ts:83`). There is no other list to register in.
- So all state lives in the database, never in memory.
- Start: a conditional update to `running` that wins once; a double click does nothing; a running one is kicked again (`C/contacts/import/crm-import-run.service.ts:11-31`).
- Resume: work goes in chunks of 200, one after another, and SQL skips a row already done (`C/contacts/import/crm-import.applier.ts:13-14`, `:36-41`, `:66-69`). For a broadcast the wall is `unique (broadcast_id, contact_id)` (docs/77 §4) plus the unique `messages.dedup_key`.
- Failure: the run is stored as `failed` with its totals, the event is told, and «run» continues the rest (`crm-contact-import.job.ts:59-71`). The log holds the id and the error name, never a number.
- Limits: shutdown waits 20 s at most (`apps/api/src/common/jobs/shutdown/stop-within.ts:4`). A job counts as stale when its last success is older than 3 intervals, at least 10 min (`apps/api/src/common/jobs/beats/staleness.ts:3-13`). A pass must therefore be one short batch, and the next batch comes from the timer or a kick.
- After queueing message rows call `wakeSender()` or `wakeOn(n)` (`apps/api/src/common/jobs/sender-wake.ts:51-61`).
- An empty kapso balance does not fail a row. It becomes a payment hold: queued, the try not counted (`apps/api/src/modules/messaging/whatsapp/drivers/meta/graph-errors.ts:89-98`, code name in `apps/api/src/modules/messaging/whatsapp/sender/hold/payment-hold.ts:11`). The broadcast job must read that hold and stop queueing more.
- Tests to copy: `C/contacts/import/tests/crm-contact-import.job.test.ts` (off skips, failure stored, no number in the log), `crm-import-resume.http.test.ts` (a failed run continues, a double run adds nothing), `C/inbox/jobs/tests/inbox-jobs.test.ts`. All use fakes. Races and idempotency in SQL are proven by the SQL specs.

## 10. Audit rows

- `AuditService.record({ actorId, entity, entityId, action, before, after })` (`apps/api/src/common/audit/audit.service.ts:5-32`). It is a second request, so it can be lost after the change.
- Phase 5 writes the audit row in the same SQL function as the change ([P5] `mig/20261230000120_lead_move.sql:33`). Do this for start, pause, resume, cancel.
- Audit a broadcast's state changes, not each recipient. Put ids and counts in it, no phone and no name.
- I found no fixed list of audit entities to extend. The activity page is another log (requests); its labels are optional, a missing one shows the raw key (`apps/staff-web/src/features/reporting/activity/activity-format/activity-format.ts:21-29`).

## 11. The complete checklist

Database
- [ ] migrations in the range; text tests; `packages/db/src/types.ts`; RLS and explain specs.

Shared packages
- [ ] `packages/shared/src/messaging/chat/crm/broadcasts/`, its `index.ts`, `crm/index.ts`.
- [ ] event kind: the four places of section 7.
- [ ] builders, `testing/messaging/index.ts`, `packages/shared/stryker.config.mjs`.
- [ ] `packages/shared/i18n/ar.json` and `en.json`: same keys and placeholders (`packages/shared/src/i18n/i18n-parity.test.ts:19-40`), Western digits only (`i18n-digits.test.ts:14-18`), no Arabic typed in app code (`packages/i18n/src/arabic-literals.test.ts`).
- [ ] `packages/client-core/src/messaging/templates/crm/broadcasts/`, two barrels, the live glue, timeouts.

API
- [ ] module under `C/broadcasts/`, `numbers/index.ts`, `app.module.ts:136`.
- [ ] `apps/api/src/route-map/contracts.snap.json` and `routes.snap.txt`.
- [ ] `apps/api/src/common/auth/parity/access-before.json`: one line per handler with its roles (`:120-124` is the import, admin only). A missing or extra line fails.
- [ ] `apps/api/src/common/auth/ownership/owned-routes.json`: only for id routes that a teacher, sales or family role can call (`owned-routes.test-util.ts:13-23`). Admin-only broadcast routes need no line; an extra line fails as stale (`ownership.guard.test.ts:41-47`). Still write a 403 test for sales and teacher.
- [ ] off test, switch matrix test, access test, foreign-id test if needed, job test.

Web
- [ ] `apps/staff-web/src/routes/admin/broadcasts/...` and the committed `routeTree.gen.ts` (CI fails if it changes, `ci.yml:322`).
- [ ] `apps/staff-web/src/features/messaging/broadcasts/` with `api/use-broadcasts-on.ts`, `api/nav-can.ts`, an off page (model `contacts/ContactsOff/`).
- [ ] menu item: `apps/staff-web/src/components/shell/nav/admin-nav-items.ts:6-19`. The board puts it after the pipeline (`docs/design/crm/Nav.dc.html:36`, key order `:59`).
- [ ] link counts: `AdminNav/tests/AdminNav.test.tsx:48` and `AdminNav/tests/permissions.test.tsx:30` (26 on develop; [P5] raises them).
- [ ] shell: wrap `navCan` in `SectionShells.tsx:34`, and mock the new feature in both of its tests (`tests/SectionShells.test.tsx:21`, `tests/loading.test.tsx:25`).
- [ ] page access: a row in `apps/staff-web/src/features/people/auth/admin-access.ts:35-39`, last, plus its test. [P5] adds `NEVER_LANDING` for one single path; phase 6 must widen it.
- [ ] bulk bar: the board shows a «broadcast» action on the contacts page (`docs/design/crm/Contacts.dc.html:63`; code `contacts/list/ContactsPage/BulkBar/`).

Phone
- [ ] routes under `apps/staff-mobile/app/(tabs)/more/broadcasts/`, code under `apps/staff-mobile/src/inbox/leads/crm/broadcasts/`.
- [ ] access hook (model `use-contacts-access.ts:11-17`), row on the More screen (`src/more/screens/MoreScreen/use-more-screen.ts:7`, `MoreScreen.tsx:35`), row rule with tests (`src/more/sections/ContactsMoreRow/contacts-row-shown.ts:8-9`).
- [ ] fake backend for tests: `apps/staff-mobile/src/test/backend/`.
- [ ] JS only, so it ships over the air (facts.md).

Specs and docs
- [ ] every new spec in `e2e/areas.json`: SQL specs under `developOnly` (`:634-653`), browser specs in an area's `specs`. The guard fails on a spec in neither or in both.
- [ ] api code under `numbers/` is already in the area «whatsapp» (`e2e/areas.json:75`). `routes/admin/contacts/` is in no area, so a contacts web change runs the full suite; a new `routes/admin/broadcasts/` does the same until it is listed.
- [ ] docs/77 and the plan file. `docs/26a-config-survey.md` holds no `crm_*_enabled` row today, and [P5] adds a SQL reader without touching it.

Only if a bell is wanted (a new `push_kind`), as `inbox_mention` did:
- [ ] `alter type public.push_kind add value` in a migration (`mig/20261227000100_inbox_tables.sql:35`), `packages/catalog/src/enums/messaging.ts:32`, `packages/db/src/types.ts`, `packages/shared/src/notifications/{catalogue/catalogue.other.ts:46, kind-permissions.ts:44, web-path.ts:111}`, `packages/client-core/src/teaching/teacher-home/today-alerts.ts:56`, phone `src/core/push/notification-route.roles.ts:66` and `notification-route/notification-route.ts:64,128`, api `common/push/dispatch/push.rules.test.ts:15` and `common/push/push.service/tests/kinds.test.ts:18`, both snapshots. An installed app does not know the new kind.

Only if a new setting is wanted (for example a daily cap), as [P5] did with `crm_pipeline_source`:
- [ ] `packages/settings/src/domains/crm/` (definition, types, test), `domains/index.ts`, `layout.ts`, `ownership.ts`, `value-groups/value-groups.ts` and its count test, `packages/shared/src/settings/exports.test.ts`, `layout.test.ts`, `apps/staff-web/src/features/platform/settings/hub/hub-search.test.ts`, contracts snapshot, both i18n files.
- [ ] if SQL reads it: `packages/settings/src/seed/seed-entries.sql-keys.test.ts:23-35` (exact match) and a pin in `sql-defaults.migration.test.ts`. The same two lists apply if SQL reads the switch.

## 12. What CI checks (`.github/workflows/ci.yml`)

- A draft PR runs everything but e2e (`:7`, `:687-690`). So browser and SQL specs have never run until the PR is ready. Write them down as «not run yet».
- A PR runs the desktop project only (`:808`, `:827`); a push to develop runs the phone size too.
- verify (`:244-268`): lint, typecheck with both mobile bundles, web and api tests in 4 parts, mobile in 2, family web, others; route tree unchanged (`:322`), mobile bundle size (`:327`), one scroll area (`:373-375`).
- guards (`:440-472`): dup, knip, queries, cycles, packages, ownership, tsconfig, escapes, comments, comment-language, units, move-only, components, shared-types, mappers, expand-only, lint, baselines, loosened, e2e-areas (`:473`). Folder cap runs in its own job. gitleaks scans the commits (`:611`).
- Packages guard: no new edge is needed (`refactor/guards/packages.json`).
- No workflow runs `mutation:crm` or `mutation:pipeline`; `classroom-live.yml:232-233` runs others. Mutation tests here are run by hand in a cloud session.
- A change under `packages/db`, `components/shell/`, `features/people/auth/` or the route tree runs the full e2e suite (`tools/scripts/ci-checks/e2e-areas/select.mjs:21-25`). Phase 6 touches all of them.

## 13. e2e: what to reuse

Core helpers
- `e2e/support/core/messages.ts`: `setSetting` `:53`, `seedLead` `:38`, `freshDigits` `:25`, `messagesFor` `:69`.
- `e2e/support/core/wa-stub.ts`: `stubReset` `:34`, `stubSent` `:31`, `stubStatus` `:48` (delivered, read, failed with a code), `stubTemplateStatus` `:53`, `setMessaging` `:57` (sending is off by default in e2e).
- `e2e/support/messaging/inbox.ts:32` `stubFail({ to, code })`; `e2e/support/messaging/wa-lines.ts`: `sentVia` `:42`, `stubLineHealth` `:64` (quality rating), `messagesWithLine` `:93`, `SINGLE_LINE` `:14`.
- `e2e/support/messaging/message-queue.ts`: `clearQueue` `:17`, `queueRenewal` `:35`. Use the last one to prove that a broadcast leaves held automatic rows alone.
- `asRole` from `e2e/support/core/fixtures`, `gotoLoaded`, `withSql`, `rolledBack` and `userId` from `support/core/rls`.
- A failed marketing send with code 131049 is already played: `e2e/tests/messaging/inbox-failures.spec.ts:10-37`, `:61-71`.

SQL spec patterns (folder `e2e/tests/messaging/crm-contacts*.sql.spec.ts`)
- access: `crm-contacts.rls.sql.spec.ts`; two sessions: `support/messaging/crm-contacts/race.ts:8-66` with `crm-contacts-assign.race.sql.spec.ts`; 5,000 people and plans: `load.ts:7-47` with `crm-contacts-page.explain.sql.spec.ts:36-71`. `load.ts` already makes contacts, numbers, chats and tags, so it serves the audience query too.
- Database only specs run once: `test.skip(project !== 'desktop', ...)` (`crm-contacts-page.explain.sql.spec.ts:32-34`).

Screens
- One scroll area: develop `e2e/tests/platform/scroll-areas.spec.ts:99-128` turns the switch on by path. [P5] moves the helper to `e2e/support/platform/scroll-areas.ts:8-36` (1440, 1280, 390) and gives each section its own spec (`scroll-areas-pipeline.spec.ts:22-40`). Copy that one.
- Cut text and pictures: [P5] `e2e/tests/sales/crm-pipeline-layout.spec.ts:60-120` with `probeCuts` from `support/sales/crm-pipeline/layout.ts:44-45`: Arabic and English, 1280 and 390, long names, dialogs, empty page, off page. Saved to `e2e/screenshots/<spec>/`, which git ignores (`.gitignore:14`).
- [P5] uploads the whole folder as `page-screenshots-<shard>` (`ci.yml:874-880` there). On develop only `schedule-views` is uploaded (`:879-880`).
- Turn the switch on in `beforeEach` and off in `afterEach`; it is academy-wide. Fake names only.

What the stub cannot do today
- `POST /__stub/fail` is one shot for one number and answers 400 in Meta's form (`tools/wa-stub/src/control.ts:122-128`, `send.ts:63-67`). It cannot play kapso's 402 «no credits», nor «every send fails». The 402 is proven only in a unit test (`apps/api/src/modules/messaging/whatsapp/drivers/meta/tests/graph.kapso-402.test.ts:28-44`). An e2e of «stop, tell why, resume» needs a new stub control, or the hold written by SQL.
- Delivery statuses go out as Meta webhooks, never as kapso ones (`control.ts:57-66`).
- Both lines start on meta. The kapso helper flips the notifications line only (`e2e/support/messaging/kapso.ts:26`); the chat line on kapso has no helper.
- Realtime does not run in e2e, so a live update cannot be tested there; unit tests of the map cover it.
- `control.ts` has 134 lines and `state.ts` 146; the cap is 150.

## 14. Folder caps (12 code files, 12 sub-folders; `folder-cap.mjs:10`)

- Full, add nothing: `apps/api/src/modules/messaging`, `packages/shared/src/messaging` and its `chat`, `packages/client-core/src/messaging`, `apps/staff-mobile/src/inbox`, `apps/staff-web/src/features/messaging/contacts`, `apps/staff-web/src/routes/sales`, `packages/settings/src/domains`.
- One slot: `apps/staff-web/src/features/messaging` (11 folders). A `broadcasts` folder takes it.
- Room: `C/` (5 folders), shared `chat/crm` (4), client-core `templates/crm` (4), phone `src/inbox/leads/crm` (8 folders, but 11 files, so add a folder and no loose files), `routes/admin` (9 and 9), phone `(tabs)/more` (10 folders).
- Measured on [P5] by counting, not by the guard.

## 15. What earlier phases had to correct

- A big import starved lesson events; the outbox now repeats its batch, and per-row updates are silent (`docs/77-crm-contacts-plan.md:170` onwards).
- Lock order for one chat: the per-phone advisory lock first, then the conversation row. Any broadcast SQL that touches chats must follow it.
- Backfills run in their own migration, in bounded batches. Warnings print the code only, since deploy logs are public.
- The preview and the run use the same planner. Totals are stored per attempt.
- One error map per app; every action shows its error; a network error is never «not found».
- Section pages come last in the landing order, because they answer «not found» while off.
- Phase 5 found cut text at 1280 and 390, focus lost after a dialog, a phone number shown as a name, and a landing on an off page. Its plan writes status and audit in one transaction.
- Plan form: goal, architecture, decided rules, words, global constraints, review focus, tasks with failing tests first (DB, shared, API, client core, web, phone, ship), then «Left out, and choices the owner may change».

## 16. Traps

1. Adding a setting or a key to gate the section. Both exist.
2. Believing the «500 a day» text is enforced. It is only text; the sender has a daily cap for QR-paired numbers only, none for a cloud line (`apps/api/src/modules/messaging/whatsapp/drivers/evolution/evolution.client.ts:120-129`).
3. One event or one audit row per recipient.
4. Bells. Today every finally failed send rings all admins (`reminder_failed`): from the sender (`apps/api/src/modules/messaging/whatsapp/sender/message.worker.ts:97-99`) and from Meta's status webhook (`apps/api/src/modules/messaging/webhook/status/webhook.status.service.ts:61`, `:71-78`). 150 failures = 150 bells. Broadcast rows need a way out of both places. A line that pauses (no credits, bad token) already rings once per line and period (`message.worker.ts:102-107`).
5. A job pass that waits for the whole broadcast. It breaks shutdown and shows the job as stale.
6. Keeping progress in memory, or trusting the kick. The kick can be lost.
7. Queueing all rows at once. With no credits they expire after 24 h (facts.md) and the report shows failures that never left.
8. Queueing rows with `created_by` null. The e2e helper says such rows count as automatic (`e2e/support/messaging/message-queue.ts:34`), and the sender holds automatic rows while that switch is off (`message.worker.ts:123`). Read `isAutomatic` in `sender/send-stale.ts` before choosing the row shape.
9. Touching queued rows by status alone. 12 renewal rows are held on purpose; select by broadcast id only.
10. Adding admin-only routes to `owned-routes.json`, or forgetting `access-before.json`.
11. A new line in `app.module.ts`.
12. A new realtime event name, or forgetting the «joined again» branch.
13. Forgetting that a person with `broadcast.send` may lack `inbox.read`, so gets nothing live.
14. A new definer function without `revoke all`; Supabase lets signed-in users call it otherwise.
15. Calling specs green from a draft PR.
16. Leaving the switch on after a spec, or leaving messaging on.
17. Realtime «broadcast» and CRM «broadcast» are different things. `inbox_broadcast_changed` is a trigger of the inbox. Name tables and functions `crm_broadcast_*` or `broadcasts` and never reuse the first.

## 17. Open (the code cannot decide)

1. The daily cap: docs/77 §8 asks for one and the approved board says 500. Is it a fixed number, or a setting an admin can change (cost: section 11, last block)?
2. Failed broadcast messages: today each one rings every admin. Silence them and show them in the report only, or one summary bell at the end (cost: section 11)? A stop for no credits already rings once.
3. The phone: `docs/design/crm/` has phone boards for the inbox and the pipeline, none for broadcasts. Is the phone the whole wizard, or list, report, pause and resume only?

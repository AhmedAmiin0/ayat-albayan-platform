# 77 · The CRM inside the platform: build plan (phase 1, foundation)

> Executors: build task by task, test first (rule 14); steps use checkboxes. Read the design
> (`docs/77-crm-into-platform.md`) and the boards `docs/design/crm/CrmSections.dc.html`,
> `Permissions.dc.html` and `Nav.dc.html` first: this plan argues from them and builds only §11
> item 1.

**Goal:** lay the ground every later CRM phase stands on, without changing anything that works
today: a conversation and a contact per person (expand only, kept filled by the trigger path that
keeps `thread_summaries`), the channel column on `wa_numbers`, ten section switches (all off), the
new permission keys, and the «أقسام التواصل» page on web and phone.

**Architecture:** the DB gains `conversations`, `contacts` and `contact_identities`.
`thread_summary_refresh(phone)` (the newest body, migration 20261106001100) also calls
`crm_conversation_ensure(phone)`, which resolves the phone to its records (guardian through
`guardian_phones` > teacher > lead), finds or makes the person's contact, adds the identity and the
conversation, and fills `messages.conversation_id` for that phone. A batched backfill does the same
for every existing phone; `crm_conversation_parity()` counts the gaps. The ten switches are owned
settings (`ownedBy: 'crm_sections'`, `patch: false`) written only by `PUT /admin/crm/sections`,
which refuses Instagram and Messenger while no enabled `wa_numbers` row of that channel exists.
`CrmSectionGate` (API) and `crmSectionOn` (`@ab/settings`) are the one place later phases ask
whether a section is on: off = their new routes answer 404 and their UI is hidden.

**Tech:** Supabase migrations (plpgsql), NestJS, zod, `@ab/settings`, `@ab/catalog`, `@ab/shared`
routes, `@ab/client-core` query options, React 19 + TanStack (web), Expo Router (phone), vitest,
jest-expo, Playwright SQL specs (`e2e/tests/messaging/*.sql.spec.ts`), Stryker.

## Global constraints

- CLAUDE.md rules 1–25: ≤ 150 lines a file of ≤ 100 characters, ≤ 50 lines a function, ≤ 3
  params (4 per constructor), no `any`, no non-null assertions, no suppressions, zod at every
  boundary, lookup tables over if-chains, component folders, kits and tokens only, `@/` imports,
  tests beside the code.
- **Nothing that works today changes.** No read path moves to `conversations`; no column is
  dropped or renamed; no data is deleted. `inbox.read`, `inbox.send`, `inbox.media` and
  `inbox.lists` keep their meaning and grants. No `crm_*` switch gates an existing route or screen.
- Every switch defaults to **false**; turning one off never deletes data.
- A teacher never receives a phone number (docs/71 Part 2): `conversations.external_id` and
  `contact_identities.external_id` are phones, so teachers get no direct read of either table,
  exactly as `messages` today (their chats come through the API by opaque ref).
- Migrations `20261222000100`–`20261222000199`, each with `lock_timeout`, a MANUAL ROLLBACK header
  and safe to run twice. Load `supabase-postgres-best-practices` before writing SQL.
- Mobile: JS only. No new native module, permission, config plugin or app.json field;
  `node tools/scripts/ci-checks/native-changes.mjs <OTA baseline>` prints no native change.
- Arabic wording from the board, in Modern Standard Arabic, in `packages/shared/i18n/ar.json`
  (and `en.json`).

## Review focus

1. A phone that is a family's second number joins the family's contact (Task 2, SQL spec).
2. A lead later converted to a guardian: one contact with both links, named after the guardian.
3. The refresh still runs once per phone under the advisory lock; the update it makes to
   `messages.conversation_id` does not re-enter the refresh (Task 2).
4. Sales read exactly the conversations `messages_sales_read` lets them read today; teachers none.
5. `PATCH /settings` can never write a `crm_*` key; Instagram/Messenger refuse while unconnected.
6. Today's inbox routes answer as before with every `crm_*` switch off (Task 5 test).

---

### Task 1: Plan (this file)

- [x] Commit `docs(repo): plan phase 1 of the crm inside the platform`.

### Task 2: Conversations, contacts, identities (DB, expand only)

**Files:** `packages/db/supabase/migrations/20261222000100_crm_conversations.sql` (tables, enums,
columns, RLS, indexes), `20261222000110_crm_conversation_ensure.sql` (resolver, ensure, the
extended `thread_summary_refresh`), `20261222000120_crm_backfill.sql`,
`20261222000130_crm_parity.sql`; `packages/db/src/types.ts` (generated shape, by hand where CI
regenerates); SQL specs `e2e/tests/messaging/crm-conversations*.sql.spec.ts`; text tests
`apps/api/src/modules/messaging/numbers/crm/tests/crm-*.migration.test.ts`.

**Produces:** enums `conversation_channel`, `conversation_status`; tables `conversations`,
`contacts`, `contact_identities`; `messages.conversation_id`; `wa_numbers.channel`, `page_id`,
`ig_user_id`; functions `crm_phone_links(text)`, `crm_contact_ensure(text)`,
`crm_conversation_ensure(text)`, `crm_conversation_parity()`.

- [ ] Failing SQL specs (rolled back, local stack in CI):
  - a new inbound and a new outbound message each get a `whatsapp` conversation, a contact and an
    identity; `messages.conversation_id` is set;
  - the same phone on the chat and notifications lines → one conversation;
  - a guardian's second number joins the guardian's contact (two identities, one contact);
  - a phone that is both a lead and a guardian → one contact with both links, named after the
    guardian; a teacher's phone → the teacher link;
  - after the backfill `crm_conversation_parity()` reads zero gaps;
  - RLS: admin reads all; sales read only conversations of `my_sales_phones()`; a teacher reads
    none, even of their students' families (phones never reach a teacher).
- [ ] Failing text tests: lock_timeout and MANUAL ROLLBACK in each file; `unique (channel,
  external_id)` on both tables; RLS enabled with no write grant; an index for every filter.
- [ ] Red; write the migrations; green; commit
  `feat(db): add conversations, contacts and identities kept by the thread trigger`.

### Task 3: Precedence resolver (pure) and the settings

**Files:** create `packages/settings/src/domains/crm/crm.ts` (+ `crm-sections.ts`, tests);
modify `registry.ts`, `ownership.ts`, `layout.ts`, `value-groups.ts` and their pinned tests;
`packages/shared/src/messaging/chat/crm/contact-links.ts` (pure precedence, mirrors the SQL).

**Produces:** `CRM_SETTINGS` (ten bool keys, default false, module `crm`, `ownedBy:
'crm_sections'`, `patch: false`, `public: true`); `CRM_SECTIONS`, `crmSectionSchema`,
`CRM_SECTION_KEY`, `CRM_CHANNEL_SECTIONS`, `crmSectionOn(values, section)`;
`contactLinks(records)` → `{ guardian_id, teacher_id, lead_id, display_name }`.

- [ ] Failing tests: every key bool/false/module crm and owned; PATCH never writes them;
  `crmSectionOn` false by default and per key; `contactLinks` precedence (guardian > teacher >
  lead; name from the first; every link kept).
- [ ] Red; implement; green; Stryker on `contact-links.ts` and `crm-sections.ts`; commit
  `feat(settings): add the ten crm section switches, all off`.

### Task 4: Permission keys

**Files:** create `packages/catalog/src/permissions/catalog.crm.ts`; modify `catalog.data.ts`,
i18n `permissions.items`; migration `20261222000140_crm_permissions.sql`; api seed test.

**Produces:** the docs/77 §5 keys with grants: sales `inbox.read_all`, `inbox.claim`,
`inbox.notes`, `inbox.close`, `inbox.ai_suggest`, `inbox.template_after_window`,
`contacts.read`, `contacts.edit`, `pipeline.read`, `pipeline.move`; teacher `inbox.notes`,
`inbox.close`, `inbox.ai_suggest`; the system admin holds every key. Custom roles holding
`inbox.send` get `inbox.notes`, `inbox.close`, `inbox.ai_suggest` (their closest existing grant);
nothing else, so no custom role reads beyond its own chats.

- [ ] Failing tests: `defaultGrantsOf` per role; the migration seeds exactly those rows; existing
  `inbox.*` grants unchanged.
- [ ] Red; implement; green; commit `feat(catalog): add the crm permission keys`.

### Task 5: API: sections endpoint and the gate

**Files:** `packages/shared/src/messaging/chat/crm/sections/*` (schemas, routes, errors);
`apps/api/src/modules/messaging/numbers/crm/sections/*` (module, controller, service, repo, settings
store); `apps/api/src/modules/messaging/numbers/crm/gate/*` (`CrmSectionGate`, `@CrmSection()` guard);
`packages/client-core/src/messaging/templates/crm/*` (query options, keys, calls).

**Produces:** `GET /admin/crm/sections` (`settings.read`) → `{ sections: [{ section, on,
locked }] }`; `PUT /admin/crm/sections/:section` (`settings.write`) body `{ on }` → the view; 409
`crm_channel_not_connected` for Instagram/Messenger without an enabled row of that channel;
audited. `CrmSectionGate.assertOn(section)` → 404 `crm_section_off`.

- [ ] Failing tests: view with no rows (all off, both channels locked); a save writes only its
  key and audits; a locked channel refuses ON but accepts OFF; the gate answers 404 when off and
  passes when on; today's inbox routes answer 200 with every switch off.
- [ ] Red; implement; green; update `contracts.snap.json`; commit
  `feat(api/crm): add the crm sections endpoint and the section gate`.

### Task 6: «أقسام التواصل» on web

**Files:** `apps/staff-web/src/features/platform/settings/pages/CrmSectionsPage/*`, route
`apps/staff-web/src/routes/admin/settings.crm-sections.tsx`, hub row (`hub-paths.ts`,
`HubTable.tsx`, `HubStatus`), `admin-access.ts` (settings.read already covers it).

- [ ] Failing tests: the table lists ten rows with name, description, a switch and the extra
  setting; the banner says «كل الأقسام متوقفة حتى تشغّلها» then «يعمل 1 من 10 أقسام»; a toggle
  calls `PUT /admin/crm/sections/:section`; a locked row is disabled and reads «غير متصل»; the
  banner links to the Roles page.
- [ ] Red; implement with web-kit (`Switch`, `Callout`, table tokens); green; commit
  `feat(staff-web): add the crm sections page`.

### Task 7: «أقسام التواصل» on the phone

**Files:** `apps/staff-mobile/src/ops/settings/CrmSectionsScreen/*`, route
`apps/staff-mobile/app/(tabs)/more/ops/settings/crm-sections.tsx`, a row in
`src/more/sections/AdminOpsSection.tsx`, `route-permissions.ts`.

- [ ] Failing jest-expo tests: ten `SwitchRow`s with their descriptions; a toggle calls the API;
  a locked row is disabled; the summary line; hidden without `settings.read`.
- [ ] Red; implement with mobile-kit; green; native-changes check prints nothing native; commit
  `feat(staff-mobile): add the crm sections screen`.

### Task 8: Ship

- [ ] Design review (heuristic-evaluation, design-qa-checklist, critique-brand-consistency)
  against `CrmSections.dc.html`; fix; summarise in the PR.
- [ ] Verify in the session: `pnpm lint`, typecheck and tests of every touched workspace, the
  guards, knip, jscpd.
- [ ] One DRAFT PR into develop titled
  `feat(db): add conversations, contacts and the crm section switches`; body: behaviour → test,
  each migration with its rollback, the role × key table, the native-changes output, the design
  review, owner steps. CI green. Do not merge.

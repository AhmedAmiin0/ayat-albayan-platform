# 77 · The CRM inside the platform: build plan (phase 2, the inbox)

> Executors: build task by task, test first (rule 14); steps use checkboxes. Read the design
> (`docs/77-crm-into-platform.md` §3–§6), the phase 1 plan (`docs/77-crm-into-platform-plan.md`)
> and the boards `docs/design/crm/Main.dc.html`, `InboxPhoneList.dc.html`,
> `InboxPhoneChat.dc.html` and `Permissions.dc.html` first. Their layout and Arabic wording are the
> source of truth. This plan builds only §11 item 2.

**Goal:** one inbox for every role with owners, statuses, internal notes and per-person unread
counts behind `crm_inbox_enabled` (default off), and, for everyone and ungated, one-tap copy,
«تحديد عدة رسائل» (copy and forward several), the reply-window hint, the phone list's compact
density and a new composer whose text box grows without an inner scrollbar.

**Architecture:** phase 1 keeps one `conversations` row per WhatsApp phone, filled by the trigger
path that keeps `thread_summaries`. Phase 2 adds `conversation_notes`, `conversation_reads`, an
`assigned_at` on `conversations`, `profiles.inbox_available`, `profile_presence.viewing_id` and an
`inbox_mention` bell kind (migrations `20261227000100`–`199`). A trigger on `messages` moves the
status (inbound → pending, our reply → open) through the same rules as the pure state machine in
`@ab/shared`. One security-definer RPC, `crm_inbox_page(…)`, answers the gated list: it joins
`v_threads` to `conversations` on `channel = 'whatsapp' and external_id = phone_e164` and to
`conversation_reads`, applies the visibility rules, filters by tab, status, assignee and channel and
pages by keyset. The API module `apps/api/src/modules/messaging/numbers/crm/inbox` holds the new
routes, every one behind `@CrmSection('inbox')` (404 while off) and a permission guard; writes emit
`conversation.assigned`, `conversation.status_changed` and `conversation.note_added` through the
outbox; the snooze-wake and auto-assign jobs are `@BackgroundJob`s. Clients read through one
`queryOptions` per endpoint in `@ab/client-core`, and the Realtime map there invalidates the keys.

**Tech:** Supabase migrations (plpgsql), NestJS, zod, `@ab/settings` (`crmSectionOn`), `@ab/catalog`
keys, `@ab/shared` routes and events, `@ab/time` formatters, `@ab/client-core`, web-kit and
mobile-kit (`@expo/ui` field), React 19 + TanStack, Expo Router, vitest, jest-expo, Playwright SQL
specs, Stryker.

## Ownership rules (decided)

- A chat's owner is `conversations.assignee_id`. Claiming or assigning a chat never writes
  `leads.assigned_to`: the lead's owner drives commissions, and the contact panel shows it apart.
- With `crm_inbox_enabled` on, a person sees today's set (every chat for sales and the admin, a
  teacher's families for a teacher) **plus** the chats assigned to them, plus the unassigned chats
  when they hold `inbox.claim`, plus every chat when they hold `inbox.read_all`. Nobody sees less.
- Tabs are filters over that set: «محادثاتي» = assigned to me; «غير مسندة» = no assignee (only with
  `inbox.claim`); «الكل» = my whole visible set (sales see this tab only with `inbox.read_all`;
  without it their list stays today's list).
- First switch-on state, by one idempotent seed that touches only rows still at their defaults:
  the assignee is the lead's owner when the contact has a lead with one; the status is `pending`
  («بانتظار الرد») when the last message is inbound, else `open` when it is within 7 days, else
  `closed`. A new inbound message reopens a closed or snoozed chat.
- Assistants: the system assistant role holds no `inbox.read`, and the API refuses every role but
  admin, sales and teacher (`TeacherScopes`), so assistants reach no chat today. Granting them
  `inbox.notes`, `inbox.close` or `inbox.ai_suggest` would open nothing, so no migration grants
  them; sales (who also act as assistants, docs/16) already hold the keys from phase 1.

## Read path

- Switch off: today's list and thread queries run byte for byte unchanged: no new join, no new
  query, no new column read (a test counts the calls).
- Switch on: `GET /crm/inbox/conversations` calls `crm_inbox_page` (service role only): `v_threads`
  ⨝ `conversations` ⨝ `conversation_reads` (the viewer's unread count), filtered in SQL by tab,
  status, assignee and channel, keyset-paged on `(last_message_at desc, phone_e164)`. Indexes:
  `conversations (status, assignee_id)`, `conversations (assignee_id, assigned_at)`,
  `conversation_reads (conversation_id)`, `conversation_notes (conversation_id, created_at)`.
- Visibility is enforced twice: the RPC derives the viewer's keys from `role_permissions` (the API
  cannot widen it), and the Nest guard checks the same keys before the call. Teachers keep reaching
  messages only through the API by opaque ref.

## Global constraints

- CLAUDE.md rules 1–25: ≤ 150 lines a file of ≤ 100 characters, ≤ 50 lines a function, ≤ 3
  params (4 per constructor), no `any`, no non-null assertions, no suppressions, zod at every
  boundary, lookup tables over if-chains, component folders, kits and tokens only, `@/` imports,
  tests beside the code, server time only.
- Two kinds of change: **A** (behind `crm_inbox_enabled`): tabs, the team strip, statuses,
  assignment, notes, reads, presence, the channel filter, «معاينة كـ», the contact panel's new
  parts. **B** (everyone): copy, multi-select, the reply-window hint, compact density, the
  composer. A never changes a route or screen that exists today.
- Expand only: no drop, rename or delete. Migrations `20261227000100`–`199` (free on every open
  branch), each with `lock_timeout`, a MANUAL ROLLBACK header and safe to run twice.
- A note is never sent, forwarded or copied by multi-select. A teacher never sees a number, handle,
  deal or money. «معاينة كـ» writes nothing (no send, read mark or claim).
- Mobile is JS only (OTA): no native module, permission, config plugin or app.json field. The
  family app is untouched.

## Review focus

1. Switch off: the list route makes exactly today's calls; every new route answers 404.
2. Two claims at once: one `update … where assignee_id is null` wins, the other gets 409.
3. The seed only fills rows at their defaults and is safe to run twice.
4. A note id given to the sender or the forward path is refused and nothing is queued.
5. The composer keeps every behaviour of today's (the parity list, Task 9) and sends 5,000
   characters on 200 lines whole.

---

### Task 1: Plan (this file)

- [x] Commit `docs(repo): plan phase 2 of the crm inbox`.

### Task 2: DB (expand only)

**Files:** `packages/db/supabase/migrations/20261227000100_inbox_tables.sql` (tables, columns,
kind, RLS, indexes), `…110_inbox_status.sql` (status trigger on `messages`, `crm_inbox_claim`),
`…120_inbox_seed.sql`, `…130_inbox_page.sql` (`crm_inbox_page`, `crm_inbox_team`);
`packages/db/src/types.ts`; text tests in `apps/api/src/modules/messaging/numbers/crm/tests/`;
SQL specs `e2e/tests/messaging/crm-inbox*.sql.spec.ts`.

- [ ] Failing text tests: lock_timeout and MANUAL ROLLBACK in each file; RLS on both tables; an
  index per filter; the seed's `where` keeps non-default rows.
- [ ] Failing SQL specs: inbound reopens closed and snoozed; claim race; seed idempotent; the page
  per role × key; RLS (admin all, sales by `my_sales_phones()`, teacher none).
- [ ] Red; write; green; commit `feat(db): add conversation notes, reads and the inbox page`.

### Task 3: Shared contracts and pure logic

**Files:** `packages/shared/src/messaging/chat/crm/inbox/*` (schemas, routes, errors,
`conversation-status.ts`, `assign-turn.ts`, `multi-copy.ts`, `inbox-tabs.ts`); the reply window
beside `SESSION_WINDOW_MS` (`reply-window.ts`); events in `packages/shared/src/schemas/events`;
builders `aConversation()`, `aNote()` in `testing/`; i18n `crm.inbox.*` in ar.json and en.json.

- [ ] Failing tests: every status transition and every refused one; the turn picker skips the
  unavailable and is stable; tabs per role × key; the copy format («الاسم · الوقت» per message in
  the viewer's tz, notes left out); the window («تبقّى N ساعة» → template only).
- [ ] Red; implement; green; Stryker on the four pure files; commit
  `feat(shared): add the crm inbox contracts, status machine and turn picker`.

### Task 4: API

**Files:** `apps/api/src/modules/messaging/numbers/crm/inbox/{list,team,status,assign,notes,reads,
presence,jobs}/*`.

**Produces:** `GET /crm/inbox/conversations`, `GET /crm/inbox/team` (`inbox.assign`),
`GET /threads/:phone/conversation` (`inbox.read`; a chat known by its thread key only),
`POST …/:id/claim` (`inbox.claim`), `POST …/:id/assign` (`inbox.assign`), `POST …/:id/status`
(`inbox.close`), `GET|POST …/:id/notes` (`inbox.notes`), `POST …/:id/read`, `POST …/:id/viewing`,
`PUT /crm/inbox/availability`; `?as=sales|teacher` on the reads (`inbox.preview_as`, GET only);
`InboxSnoozeWakeJob`, `InboxAutoAssignJob` (dedup `inbox-auto-assign:<id>`).

- [ ] Failing tests: every route 404 while off; today's routes unchanged while off and on; tabs per
  role; the claim race; notes and mentions (one bell row each, no push); preview-as writes nothing;
  jobs skip while off, are idempotent and skip unavailable people.
- [ ] Red; implement; green; `contracts.snap.json`; commit
  `feat(api/crm): add the inbox tabs, statuses, assignment and notes`.

### Task 5: Client core

**Files:** `packages/client-core/src/messaging/templates/crm/inbox/*` (keys, calls,
`queryOptions`, the Realtime map entries).

- [ ] Failing tests: one key factory; each event invalidates its keys; preview keys apart.
- [ ] Commit `feat(client-core): add the crm inbox queries and live map`.

### Task 6: Web, gated (A)

**Files:** `apps/staff-web/src/features/messaging/inbox/crm/*`: `InboxTabs`, `TeamNow`,
`ConversationStatusMenu`, `AssignMenu`, `NoteBubble`, `ChannelFilter`, `PreviewAs`, `ViewingNow`.

- [ ] Failing tests: hidden while off; tabs per role; the strip; claim and assign; close, snooze,
  reopen; notes in the timeline; preview-as read only; the contact panel hides sales actions and
  numbers from teachers.
- [ ] Commit `feat(staff-web): add the crm inbox tabs, statuses and notes`.

### Task 7: Phone, gated (A)

Same as Task 6 in `apps/staff-mobile/src/inbox/crm/*`, with jest-expo tests.
Commit `feat(staff-mobile): add the crm inbox tabs, statuses and notes`.

### Task 8: For everyone (B): copy, multi-select, window hint, compact list

- [ ] Failing tests: one tap copies and shows «تم النسخ»; «تحديد جزء من النص» kept; several
  messages copy as one text; forward several to ≤ 5 chats through today's forward path, targets past
  24 h disabled with the reason; compact density saved per device (rows 56, meta hidden, the
  deadline chip kept).
- [ ] Commits `feat(staff-web): …`, `feat(staff-mobile): …`.

### Task 9: The composer (B)

**Files:** mobile-kit `src/ui/form/Field/` (a multiline growing variant beside `NativeFieldInput`,
with its showcase); web-kit growing field; the web and phone composers.

- [ ] First the parity list: reply quote, edit, reactions, emoji, camera, attachments, voice notes,
  «/» quick replies, templates and the 24 h lock, restricted templates, the web send key, RTL and
  LTR, dark mode. Each becomes a test on the new field.
- [ ] The long-text regression: 5,000 characters on 200 lines: no crash, nothing lost, the caret
  visible, send sends all of it.
- [ ] Anything the native field cannot keep stays on today's field for that part and is listed.
- [ ] Commits `feat(mobile-kit): …`, `feat(web-kit): …`, then the composers.

### Task 10: Ship

- [ ] Design review (heuristic-evaluation, design-qa-checklist, critique-brand-consistency) against
  the four boards; fix; summarise in the PR.
- [ ] Verify: `pnpm lint`, typecheck and tests of each touched workspace, the guards, knip, jscpd,
  `node tools/scripts/ci-checks/native-changes.mjs`.
- [ ] One DRAFT PR into `feat/crm-foundation`; CI green; do not merge.

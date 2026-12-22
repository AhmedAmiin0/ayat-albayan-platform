# 77 · The CRM inside the platform: build plan (phase 3, contacts)

> Executors: build task by task, test first (rule 14); steps use checkboxes. Read the design
> (`docs/77-crm-into-platform.md` §2–§5, §8 «Contacts», §9, §11), the phase 1 and 2 plans
> (`docs/77-crm-into-platform-plan.md`, `docs/77-crm-inbox-plan.md`) and the boards
> `docs/design/crm/Contacts.dc.html`, `ContactImport.dc.html`, `Nav.dc.html` and
> `Permissions.dc.html` first. Their layout and Arabic wording are the source of truth. There is
> no phone board for contacts: the phone follows `InboxPhoneList.dc.html` and the staff app's own
> list screens. This plan builds only §11 item 3.

**Goal:** one list of people («جهات الاتصال») on web and phone, with tags, custom fields, saved
views, bulk actions, merging and a CSV import, and tags and fields in the inbox contact panel, all
behind `crm_contacts_enabled` (default off, never turned on by this work).

**Architecture:** phase 1 keeps one `contacts` row per person and one `conversations` row per
WhatsApp phone. Phase 3 adds `tags`, `contact_tags`, `custom_fields`, `contact_field_values`,
`contact_views`, `contact_merges`, `contact_handles`, `contact_imports` and `contact_import_rows`
(migrations `20261229000100`–`199`). The phase 2 visibility rule is lifted out of
`crm_inbox_page` into `crm_inbox_scope(viewer, as_role)` without changing what it answers, and
both the inbox page and the new `crm_contacts_page(…)` call it, so there is one rule. Writes are
security-definer functions that emit their domain events through `enqueue_domain_event` in the
same transaction. The API module `apps/api/src/modules/messaging/numbers/crm/contacts` holds the
routes, each behind `@CrmSection('contacts')` (404 while off) and its permission key; it reuses
`CrmInboxAccess` and the SQL predicates of phase 2, never a gated inbox route or service. The
import runs as a `@BackgroundJob` kick on the worker, in chunks, idempotent per import and row.
Clients read through one `queryOptions` per endpoint in `@ab/client-core`; the one Realtime map
there invalidates the keys on each `contact.*` event.

**Tech:** Supabase migrations (plpgsql, pg_trgm, `search_fold`), NestJS, zod, `@ab/settings`
(`crmSectionOn`), `@ab/catalog` keys, `@ab/core` (`normalizePhone`), `@ab/shared` routes, events
and pure rules, `@ab/time` formatters, `@ab/client-core`, web-kit and mobile-kit, React 19 +
TanStack, Expo Router (`expo-document-picker`, already installed), vitest, jest-expo, Playwright
SQL specs, Stryker.

## Decided rules

These are fixed. If code makes one impossible, that part stops and the PR says why.

### Who sees whom

- `contacts.read` is needed for any read, checked by the Nest guard and again inside the SQL.
- A person sees the contacts whose chats they may see under phase 2 (`crm_inbox_scope`), and the
  admin sees everyone. A contact with no chat row is seen by the people who see every chat (the
  admin, sales, `inbox.read_all`).
- A teacher-only contact (a teacher link, no guardian, no lead) is the admin's alone.
- The teacher role is refused whatever its keys say: a teacher never sees a number, handle, deal
  or money.
- Every id in a bulk, merge or view request is checked one by one. The answer lists the ids done
  and the ids skipped, each with its reason. Nothing widens access by the back door.

### Two independent switches

- Contacts on, inbox off: contacts work. They reuse phase 2's SQL predicates and pure rules, never
  its gated routes or services.
- Owner and notes are stored whatever the inbox switch says. Notes and the chat status are shown
  only while the inbox switch is on.
- Inbox on, contacts off: the inbox is exactly today's. All four combinations are tested.

### Keys

| Action | Key |
|---|---|
| List, page, views | `contacts.read` |
| Create, edit, tag, untag, field values | `contacts.edit` |
| Create, rename, archive a tag (inline too) | `tags.manage` |
| Create, rename, archive a field | `fields.manage` |
| Bulk assign | `inbox.assign`; taking an unassigned contact for yourself: `inbox.claim` |
| Add to a chat list | `inbox.lists`, through today's chat-lists rules |
| Merge | `contacts.merge` |
| Import (its tag and owner choices need no second key) | `contacts.import` |

An action whose key is missing is hidden in the UI and refused by the API. A saved view belongs to
the person who saved it and nobody else reads it.

### Instagram and Facebook handles

- `conversations.external_id` and `contact_identities.external_id` keep Meta's own ids (IGSID,
  PSID). A handle is never written there: phase 4's first message would not match it and the
  person would split in two.
- A typed or imported handle lives in `contact_handles (contact_id, channel, handle)`, stored
  without «@» and in lower case, searchable and used to find duplicates among contacts.
- A contact may hold only a handle. So «no identity and no link» does not make an orphan:
  emptied contacts are marked with `contacts.emptied_at`.

### Owner

- A contact's owner is `conversations.assignee_id`. Assigning never writes `leads.assigned_to`
  (commissions).
- With several chats the owner shown is the one of the latest chat; assigning sets all of them.
- A contact with no chat row (a handle only) cannot be assigned and is skipped with a reason.

### Everyone has a contact

- Leads and guardians with a phone but no message get a contact, an identity and a chat row, in
  batches, and stay filled when a lead, guardian or `guardian_phones` row is created or its phone
  changes. A failure there never aborts the lead or family write: it warns and leaves the gap to
  the parity check, as the phase 1 trigger does.

### Chats with no messages

- A chat row made without a message (backfill, a manual contact, an import) starts `closed` with
  no assignee unless one was chosen, so `crm_inbox_team` and `crm_inbox_queue` count no more than
  before. It never shows in the inbox (the page reads `thread_summaries`), and the first inbound
  message reopens it through the existing trigger.
- A chat that is `closed` with `closed_at` null (nobody closed it) opens on its first message,
  whoever sends it and however old, as a brand-new chat does on develop; a fresh inbound message
  still ends `pending`, in one update. A chat a person closed has `closed_at` and stays closed on a
  staff reply. The trigger keeps its other rules word for word and its exception handler, and the
  pure state machine in `@ab/shared` has the same `first_message` row.

### Orphans

- When `crm_contact_ensure` moves a phone's identity to another contact (a lead becomes a family)
  and the old contact is left with no identity and no link, its tags (union), field values
  (the receiving contact's value wins), handles, chats with their notes, and merge history move to
  the new contact, and the old one is marked emptied: hidden from the list and the counts.
- The phase 1 functions are replaced with `create or replace` from their newest body; every other
  line stays.

### Merging (`contacts.merge`)

- The user picks the contact that stays. Identities, the chats' `contact_id`, tags, field values,
  handles and links move to it.
- Refused with a reason when both hold a guardian, or both hold a teacher: two families or two
  teachers, not duplicates.
- Two leads may merge. The kept contact keeps its own lead link; neither lead row is changed or
  deleted.
- `contact_merges` (who, when, kept id, the merged contact's lead id and a jsonb snapshot with its
  tags, values, handles and identities) is written before the merged row is removed, in one
  transaction, with both rows locked in id order.
- The merge survives the next message: `crm_contact_ensure` must not split the person or hand the
  identity back. `crm_conversation_parity()` does not count a recorded merge as a gap; a real gap
  still counts.

### Official records win

- A contact linked to a guardian, teacher or lead takes its name from that record (phase 1).
- Contacts never write to guardians, students, teachers or leads: not on edit, import or merge.
  The UI says where the name comes from and links to that record.

### Nothing is sent

- Creating or importing a contact makes no lead, student or family and sends nothing: no
  WhatsApp, push, bell item or automation. When the person writes later, today's inbound path
  makes the lead and the lead joins the existing contact.
- A contact with no linked record has the type «جهة اتصال» (a choice the owner may change).
- Stage is read only: the lead status for a lead, the student status for a family. Changing it is
  phase 5.

### Import

- Parsed and checked on the server (`contacts.import` only): `.csv` up to 5 MB and 5,000 rows;
  UTF-8 with or without a BOM, or windows-1256; comma, semicolon or tab; quoted fields with line
  breaks. A small pure parser, no new dependency.
- Phones go through `normalizePhone`; a local number takes the wizard's default country. A number
  still ambiguous or invalid (spreadsheet damage such as `9.66551E+11` too) is held back and
  listed in the invalid-rows download, never guessed.
- Nothing is written before the review step. The preview and the run share one code path, so the
  numbers match; if data changed between them, the result reports the real numbers.
- The run is a background job, in chunks, idempotent per import and row: a retry or a double click
  adds nothing twice. It ends with a count report.
- Duplicate rules: «أكمِل البيانات الناقصة فقط» (default), «استبدل بالقيم الجديدة» (contact-owned
  values only, never an official record), «تخطَّ الصف». Rows repeated in one file are one person.
- Notes from the file become `conversation_notes` by the importer, with no mention and no bell.
- Every CSV download escapes cells starting with = + - @ (`safeText`); a phone's leading + still
  reads as a phone.
- Uploaded personal data is read through the API only (service role, `contacts.import`) and is
  never logged; a direct read of the import tables is the admin's alone, narrower than the key.

## Decisions from the review

Fixed by the review of the first build; they hold for any later change.

- **Families stay apart.** `crm_contact_ensure` never takes a contact found through the lead or
  the identity when it holds another guardian (or, with no guardian, another teacher): the new
  guardian or teacher gets a contact of its own. When a merged person's number joins a family,
  the old contact (kept side of a recorded merge, no guardian, no teacher) is merged into the
  family's by nobody (`contact.merged` takes `by_id` null); a failure only warns.
- **Live tables are never held.** The backfill runs in its own migration (`…135`), at most 2,000
  numbers a run, and warns how many lead and family numbers still have no identity; the record
  triggers live in `…130`, `guardian_phones` first (and the name triggers of `…162` in the same
  booking order: guardians, leads, teachers). A chat row is never locked when nothing changes.
- **One lock order for a chat.** The per-phone advisory lock `(850, hashtext(phone))` first,
  then the `conversations` row. A message that can move its chat (inbound or sent by a person,
  unless it is a hidden row; or any message, automated or hidden too, on a chat that never had a
  message) takes the phone's lock in `crm_inbox_status_follow` before its first update; an
  automated message on a chat that had messages takes none there, and neither does a hidden row
  (an edit, a delete or a reaction): its marker trigger updates the target message, which
  mark-as-read locks before the phone's lock. A merge
  takes the lock of every WhatsApp number of both contacts in the order `hashtext(external_id),
  external_id` (as `thread_summary_refresh_all`), before the row locks. A claim locks the
  contacts' chats in that same order, for no key update, in a statement of its own before its
  «no other owner» test, so of two people claiming at once the second sees the first owner, and
  a message insert's foreign key check never waits for a claim. Warnings print the error and
  its code only, never a number (deploy logs are public).
- **The record leads.** A family number that changes guardian or student moves with it. A renamed
  lead, guardian or teacher renames its contacts at once (`…162`). Parity counts every lead or
  family number with no WhatsApp identity as an identity gap.
- **Landing.** The contacts pages come last in both landing orders (they answer «not found» while
  off); the menu order is as designed.
- **The outbox.** One tick repeats its batch while each comes back full, up to 40 batches, and
  stops with the transport. The import tells no per-row `contact.updated`
  (`crm_contacts.quiet_updates`); `contact.tag_added` and `contact.import_finished` stay.
- **Access.** Notes need `inbox.notes`. Taking a contact skips it when any of its chats has another
  owner (reason `owned`); the claim rule applies only when the target is me and I lack
  `inbox.assign`, and «إليّ» shows with `inbox.claim` or `inbox.assign`. Create refuses a
  teacher's phone (409 `phone_taken`) and checks `contacts.read` and `inbox.read` before it
  writes; handles are written in the same transaction. The academy's own numbers
  (`wa_numbers.display_phone_e164`) are no contacts: create answers 409 `phone_taken`, and the
  import holds such a row back for every importer as an invalid row (reason `academy_number`),
  counted as invalid in the preview and the report and listed with its words in the invalid-rows
  file; a teacher-only row stays skipped. An admin-based role needs
  `contacts.read` before a write too.
  Stage ranks all eight student statuses: active, pending_renewal, trial, pending_subscription,
  new, paused, expired, churned.
- **People.** `GET /crm/contacts/people` (contacts switch, `contacts.read`) is the one source of
  staff for the owner filter, assigning and the import's owner on both apps, «أنا» first.
- **Import.** One handle parser (links to bare handles, reserved paths refused, `a-z 0-9 . _ -`),
  placeholders dropped. Two different phones are two people; a known number decides, a handle
  matches only a row with no number or a holder with no WhatsApp number, in the preview, the fold
  and the SQL alike. A new phone on a handle-only contact gives it the number and a chat. Rows
  with no number keep no note or owner and are counted. Too-long cells are held back with their
  reason; a failed import continues («أكمل الاستيراد»), its finish stores totals and tells the
  event per attempt. The invalid-rows file exists after the preview and after the run; one
  leading apostrophe before `= + - @`, a tab or a carriage return is dropped on reading. The wizard's typed tag travels as
  `tag_name` and the job finds, creates or brings back the tag. A non-admin's row that matches a
  teacher-only person is skipped. A row's own number decides even when no contact holds it yet:
  a teacher's number is never matched by its handle. A handle-only contact that an earlier row
  gave its number counts as having one for later rows (not under «skip»), so a later row with no
  number on it ends on a chat and can take an owner. Turns go only to rows that can take an
  owner; under «fill» a row whose contact already has an owner, or took a turn on an earlier row
  of the file, takes no turn (`crm_contacts_import_match` says whether it has one), under
  «replace» it still takes one. Turns are only for the automatic distribution: a named owner is
  sent with every row that ends on a chat, and the SQL claim keeps a contact somebody else owns.
  Under «skip» a known person counts as existing, not skipped, in the preview and the report
  (`crm_contacts_import_finish` returns their count as `exists`).
  The tags of a file go to SQL in batches of 1,000, one after another. Two columns mapped to
  the phone keep only the first filled number of a row, and the mapping step says so.
- **Screens.** One error map per app; every action shows its error (web in the kit alert, phone in
  the open sheet). List state and the import id live in the web route search. Picks survive
  search, filter and page, up to `CRM_BULK_MAX`. Contacts keys refresh at most once per
  `LIVE_LIST_THROTTLE_MS` and at once when the live channel joins again; inbox keys stay
  immediate; contact details share one root key. A network error is never «not found».

## Read path

- Switch off: no new route answers (404 `crm_section_off`), no nav entry, page, phone screen or
  panel part shows, and today's queries run unchanged (a test counts the calls).
- Switch on: `GET /crm/contacts` calls `crm_contacts_page` (service role only). It derives the
  viewer's keys from `role_permissions` (the API cannot widen them), filters by search
  (`search_fold` + pg_trgm on names and handles, digits on identities), tag, channel, stage, owner
  and a field value, and pages by keyset on `(last_contact_at desc nulls last, id desc)`, 25 a
  page on web. `crm_contacts_counts` answers the four built-in views.

## Global constraints

- CLAUDE.md rules 1–25: ≤ 150 lines a file of ≤ 100 characters, ≤ 50 lines a function, ≤ 3
  params (4 per constructor), no `any`, no non-null assertions, no suppressions, zod at every
  boundary, lookup tables over if-chains, component folders, kits and tokens only, `@/` imports,
  keys from factories, events and the outbox (never polling), React Compiler rules, server time.
- Expand only: no drop, rename or delete in a migration. `20261229000100`–`199` (free on every
  open branch), each with `lock_timeout`, a MANUAL ROLLBACK header, safe to run twice, backfills
  in batches.
- Events, ids only: `contact.updated`, `contact.tag_added` (once per contact and tag really added,
  deduped), `contact.tag_removed`, `contact.merged`, `contact.import_finished`.
- Mobile is JS only (OTA): no native module, permission, config plugin or app.json field; no
  Hermes-missing array methods (the repo's helpers and lint rule). The family app is untouched.
- No real names or phone numbers in tests, docs or the PR.

## Review focus

1. Switch off: every new route 404s; today's inbox and lists make exactly today's calls.
2. A sales viewer slips a teacher-only or unseen contact id into bulk, merge and view requests:
   each is skipped with a reason, nothing changes.
3. A merge survives the next inbound message; parity reads zero for it and still counts a real gap.
4. A lead who becomes a family: tags, values and notes move, the emptied contact vanishes.
5. Team and queue counts are the same before and after the backfill; the first message
   opens a chat nobody closed; a chat a person closed stays closed.
6. Import: preview and run match; a re-run and a double click add nothing twice.

---

### Task 1: Plan (this file)

- [x] Commit `docs(repo): plan phase 3 of the crm, contacts`.

### Task 2: DB (expand only)

**Files:** `packages/db/supabase/migrations/20261229000100_contact_tables.sql` (tables, handles,
`emptied_at`, RLS, indexes), `…110_contact_imports.sql`, `…120_contact_ensure.sql` (orphans and
merges in `crm_contact_ensure`), `…130_contact_backfill.sql` (batches, record triggers),
`…140_contact_status_follow.sql` (first message), `…150_contact_page.sql`
(`crm_inbox_scope`, `crm_contacts_page`, `crm_contacts_counts`, `crm_inbox_page` on the scope),
`…160_contact_writes.sql` (tags, values, assign, create, edit, merge, events),
`…170_contact_parity.sql`; `packages/db/src/types.ts`; text tests in
`apps/api/src/modules/messaging/numbers/crm/tests/contact-*.migration.test.ts`; SQL specs
`e2e/tests/messaging/crm-contacts*.sql.spec.ts` (EXPLAIN over 5,000 contacts).

**Produces:** the tables above; `crm_contact_absorb(old, new)`, `crm_contact_chat_ensure(phone,
assignee)`, `crm_contacts_backfill(batch)`, `crm_inbox_scope`, `crm_contacts_seen`,
`crm_contacts_page`, `crm_contacts_counts`, `crm_contacts_tag`, `crm_contacts_untag`,
`crm_contacts_set_value`, `crm_contacts_assign`, `crm_contacts_merge`, `crm_contacts_tell`.

- [ ] Failing text tests: lock_timeout and MANUAL ROLLBACK in each file; RLS on every table, no
  write grant to authenticated; an index per filter; tag names unique on `lower(btrim(name))`;
  `crm_contact_ensure` keeps every line of its phase 1 body.
- [ ] Failing SQL specs: orphan move; merge refusal (two guardians, two teachers); two leads merge
  and both lead rows stay; merge race; merge survives the next message; parity with a merge and a
  real gap; team counts before and after the backfill; the first message opens, a closed chat stays
  closed; tag_added once per real add; visibility per role × key.
- [ ] Red; write; green; commit `feat(db): add contact tags, fields, views, merges and imports`.

### Task 3: Shared contracts and pure logic

**Files:** `packages/shared/src/messaging/chat/crm/contacts/*`: `contracts/` (schemas, routes),
`csv/` (parser, decoder), `import-map/` (column mapping), `import-rows/` (phones, handles, the
duplicate rule, rows repeated in a file), `merge-rule/`, `contact-type/`, `field-value/`; the
`first_message` row in `conversation-status.ts`; events in `packages/shared/src/schemas/events`;
builders `aContact()`, `aTag()`, `aField()`, `anImportRow()` in `testing/`; i18n `crm.contacts.*`.

- [ ] Failing tests: the parser (BOM, windows-1256, comma, semicolon, tab, quotes, line breaks,
  5,000 rows, over-size refused); column guesses; local numbers with the chosen country; damage
  such as `9.66551E+11` invalid; handles normalised; the three duplicate rules and in-file repeats;
  the merge rule; each field type's validation; the contact type and stage labels.
- [ ] Red; implement; green; Stryker on the parser, mapping, duplicate and merge rules; commit
  `feat(shared): add the crm contacts contracts, csv parser and merge rule`.

### Task 4: API

**Files:** `apps/api/src/modules/messaging/numbers/crm/contacts/{access,list,contact,tags,fields,
views,bulk,merge,import,store}/*`.

**Produces:** `GET /crm/contacts`, `GET /crm/contacts/counts`, `GET|POST /crm/contacts/:id`,
`POST /crm/contacts`, `PATCH /crm/contacts/:id`, `POST|DELETE /crm/contacts/:id/tags/:tagId`,
`PUT /crm/contacts/:id/fields/:fieldId`, `GET|POST|PATCH /crm/tags`, `GET|POST|PATCH
/crm/fields`, `GET|POST|PATCH|DELETE /crm/contact-views`, `POST /crm/contacts/bulk/{tag,untag,
assign,list}`, `POST /crm/contacts/merge`, `POST /crm/contact-imports` (upload),
`PUT /crm/contact-imports/:id` (mapping, rule, country, tag, owner → preview),
`POST /crm/contact-imports/:id/run`, `GET /crm/contact-imports/:id`,
`GET /crm/contact-imports/:id/invalid.csv`; `ContactImportJob` (kick).

- [ ] Failing tests: every route 404 while off; the four switch combinations; per role × key;
  ids slipped into bulk, merge and views; the teacher refused; done/skipped answers; import
  preview equals the run; re-run and double click; nothing sent.
- [ ] Red; implement; green; commit `feat(api/crm): add contacts, tags, fields, views and import`.

### Task 5: Client core

**Files:** `packages/client-core/src/messaging/templates/crm/contacts/*` (keys, calls,
`queryOptions`, the Realtime map entries).

- [ ] Failing tests: one key factory; each `contact.*` event invalidates its keys.
- [ ] Commit `feat(client-core): add the crm contacts queries and live map`.

### Task 6: Web

**Files:** `apps/staff-web/src/features/messaging/contacts/*` (list, filters, views, bulk bar,
contact page, create and edit, tags page, fields page, import wizard) and the inbox contact panel.

- [ ] Failing tests: hidden while off; a missing key hides its action; views with counts; save,
  rename, delete a view; keyset previous and next; bulk done and skipped; merge refusal shown;
  the wizard's four steps and its summary; the panel's tags and fields read and edit.
- [ ] Commit `feat(staff-web): add the crm contacts pages and import wizard`.

### Task 7: Phone

**Files:** `apps/staff-mobile/src/contacts/*` and the inbox contact panel; one `LazyList`; the
import wizard with `expo-document-picker` (already installed, JS only).

- [ ] Failing jest-expo tests mirroring Task 6.
- [ ] Commit `feat(staff-mobile): add the crm contacts screens`.

### Task 8: Ship

- [ ] Design review (heuristic-evaluation, design-qa-checklist, critique-brand-consistency) in
  Arabic RTL and English, light and dark, at 390 px; fix; summarise in the PR.
- [ ] Verify: `pnpm lint`, typecheck and tests of each touched workspace, the guards, knip, jscpd,
  `node tools/scripts/ci-checks/native-changes.mjs`.
- [ ] One DRAFT PR into `develop`; CI green; do not merge.

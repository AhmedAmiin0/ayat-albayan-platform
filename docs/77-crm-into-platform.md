# 77 · The CRM inside the platform

Owner, 2026-12-18: «migrate all the crm to be inside the platform … make roles and permissions for
each section … make it configurable so i can turn it on or off … handle migration from the crm …
our crm can handle multiple platforms like insta facebook or wa», and «optimize and enhance the
current inbox … reuse». Decisions on open points: «leave all of this configurable for now».
The canvas was approved the same day (§13).

## 1. Intent

One place for every conversation with families and leads. The old CRM (wacrm, its own database)
is retired: its features live in the platform's inbox and staff pages, for WhatsApp, Instagram and
Facebook Messenger. Nothing new is forced on anyone: every CRM section ships switched off, and each
role's rights are set on the Roles page.

## 2. Goals, non-goals, anti-goals

- Goals:
  - Every CRM feature in the platform: inbox, contacts with tags and custom fields, CSV import,
    pipelines and deals, broadcasts, automations (flows are automations with branches), AI
    replies with a knowledge base, a dashboard, quick replies, templates, API keys and outgoing
    webhooks.
  - Instagram and Messenger in the same inbox as WhatsApp.
  - One switch per section and permission keys per section.
  - A re-runnable import of the CRM's data.
  - Web and phone in the same release.
- Non-goals: new roles (the existing roles get the new keys); broadcasts on Instagram or Messenger
  (Meta does not allow them); a second inbox.
- Anti-goals (a failure even if it works):
  - Any message sent twice during or after the cut-over.
  - A teacher seeing a family's number or any money figure.
  - An internal note reaching a customer.
  - A switch that deletes data.
  - A CRM feature visible while its switch is off.
  - Any write to the CRM database. It is read only and never paused.

## 3. What exists today (reuse, do not rebuild)

| Need | Already there |
|---|---|
| Messages and media | `messages` (migration 20261001000072 and later alters), media copy job `CrmMediaCopyJob` |
| Thread list | `thread_summaries`, keyed by `phone_e164` (20261028000921), `v_threads` |
| Lines and drivers | `wa_numbers` (20261023000620): `purpose`, `provider`, `meta_app_id` → `wa_meta_apps` (20261217000100) |
| Lists | `chat_lists`, `chat_list_threads` (20261020000520), web + mobile `lists` |
| Quick replies | `saved_replies` (20261025000670), module `messaging/saved-replies` |
| Templates | `message_templates`, `wa_template_line_syncs`, `crm_template_copies` |
| Reply and forward | `messages.reply_to_message_id`, `forwarded_from_id` (20261025000690): forward to ≤ 5 chats, skip targets past 24 h |
| Reactions | `messages.their_reaction` / `our_reaction` (20261028000930). WhatsApp allows one per sender, so the columns are enough |
| Presence | `profile_presence` (20261030000985) |
| Leads and owners | `leads.assigned_to`, `lead_status` enum, sales auto-assign setting |
| Roles and rights | `roles`, `role_permissions` (20261005000220), catalogue `packages/catalog/src/permissions/catalog.data.ts` (`inbox.read`, `inbox.send`, `inbox.media`, `inbox.lists`) |
| Section switch pattern | `whatsapp_calls_enabled` in `packages/settings/src/domains/messaging.ts`: off hides the UI and every route answers 404 |
| Events | `domain_events` outbox (20261123000100) |
| CRM importer | `tools/migrate/src/sources/crm*.ts`, `import_items` (20261001000160) |
| API modules | `apps/api/src/modules/messaging/{inbox,chat-lists,saved-replies,numbers,webhook,whatsapp,…}` |
| Clients | web `apps/staff-web/src/features/messaging/inbox`, phone `apps/staff-mobile/src/inbox/*`, `expo-clipboard` already in the staff build (`src/core/lib/clipboard.ts`), `@expo/ui` ~57 installed |

## 4. Data model (expand first, then switch)

A chat is keyed by a phone number today. Instagram and Messenger users have no number, so a chat
gets its own identity first. Every step below is expand → backfill → parity check → switch. The old
phone routes stay alive for installed apps until the next store build has replaced them.

- `conversations` (new): `id`, `channel` (`whatsapp` | `instagram` | `messenger`), `external_id`
  (E.164 for WhatsApp, IGSID, PSID), `contact_id`, `status` (`open` | `pending` | `snoozed` |
  `closed`), `assignee_id`, `snoozed_until`, `closed_at`, summary columns moved from
  `thread_summaries` (last message, unread for the team, inbound times per line).
  `unique (channel, external_id)`. A WhatsApp conversation stays one per phone across both lines,
  as today; the line stays on each message.
- `messages.conversation_id` (new column, backfilled from the phone), and `thread_summaries` kept
  in step by the same trigger until clients read `conversations`.
- `contacts` (new): one row per person, with `contact_identities (contact_id, channel,
  external_id, unique (channel, external_id))`. A guardian with a second number is one contact
  with two identities. `lead_id`, `guardian_id` and `teacher_id` are each nullable and unique, and
  a contact may hold several (a guardian who started as a lead keeps both). When a phone matches
  several records the order is guardian (second numbers included), then teacher, then lead. The
  name comes from the first match. A link held by a contact with nothing above it (a lead-only
  contact made before the family existed) moves to the person's contact. `crm_conversation_parity()`
  must read zero on staging before production.
- Phase 1 keeps these filled from the path that keeps `thread_summaries` (migration
  20261222000110): a new message gets its `conversation_id` on insert, and each refresh of a chat
  re-links its contact. Nothing reads them yet; today's inbox still reads by phone. Read access
  mirrors `messages`: the admin all, sales the phones of `my_sales_phones()`, teachers none directly
  (the identity is a phone), so a teacher's chats keep coming through the API by opaque ref.
- `wa_numbers` becomes the channel-account table: `channel` (default `whatsapp`), plus `page_id`
  and `ig_user_id` for Messenger and Instagram. Tokens stay in Vault, as today.
- Small new tables:
  - Chat: `conversation_notes` (internal notes, merged into the timeline by time, never sent),
    `conversation_reads (profile_id, conversation_id, last_read_at)` for unread counts per person.
  - Contacts: `tags`, `contact_tags`, `custom_fields`, `contact_field_values`.
  - Sales: `pipelines`, `pipeline_stages`, `deals`.
  - Sending: `crm_broadcasts`, `crm_broadcast_people (unique (broadcast_id, contact_id))`
    (built names; columns and rules in `docs/77-crm-campaigns-plan.md`),
    `automations`, `automation_steps`, `automation_runs (unique dedup_key)`.
  - AI and integrations: `ai_knowledge_items`, `api_keys` (hash only), `webhook_endpoints`,
    `webhook_deliveries` (through the outbox).
- Rules for every table: RLS plus Nest guards, times in UTC, an index for every filter (checked by
  EXPLAIN in CI), explicit column lists, bounded reads, and a typed domain event for every write.

## 5. Permissions and switches

- Today's inbox is never gated. Its routes, screens, sending, lists and quick replies keep working
  whatever the switches say. A switch gates only what its own phase adds.
- One setting per section, `crm_<section>_enabled`, default **false**. `crm_inbox_enabled` gates
  only the new inbox features of phase 2 (statuses, notes, the team strip, the channel filter).
  Off follows the calls pattern: hidden on web and phone, the new routes answer 404, the jobs skip.
  Turning a section off never deletes data.
- One page, «أقسام التواصل», shows the switches. Instagram and Messenger stay locked until a
  channel account is connected (§7).
- The inbox improvements in §6 apply to every role. Permissions decide only who may do what.
- `inbox.read`, `inbox.send`, `inbox.media` and `inbox.lists` keep their meaning and grants.
  The new keys only add rights: no role sees less than today.

| New key | Admin | Sales | Teacher | Assistant |
|---|---|---|---|---|
| `inbox.read_all` | ✓ | ✓ | | |
| `inbox.claim` (take an unassigned chat) | ✓ | ✓ | | |
| `inbox.assign` (to a colleague) | ✓ | | | |
| `inbox.notes`, `inbox.close` (close and snooze), `inbox.ai_suggest` | ✓ | ✓ | ✓ | ✓ |
| `inbox.template_after_window` | ✓ | ✓ | | |
| `inbox.preview_as` | ✓ | | | |
| `contacts.read`, `contacts.edit` | ✓ | ✓ | | |
| `contacts.import`, `contacts.merge`, `tags.manage`, `fields.manage` | ✓ | | | |
| `pipeline.read`, `pipeline.move` | ✓ | ✓ | | |
| `pipeline.manage`, `broadcast.send`, `automation.manage`, `ai.manage` | ✓ | | | |
| `crm.dashboard`, `channels.manage`, `api.manage` | ✓ | | | |

Assistants keep today's rule: they see and act only in their own chats.

Roles outside the table: the system assistant role holds no inbox key today, so it gains none.
A custom role gains `inbox.notes`, `inbox.close` and `inbox.ai_suggest` only when it already holds
`inbox.send` (its closest existing grant), and never a key that would let it read beyond its own
chats or an admin-only key (migration 20261222000140).

Fixed privacy rules, not keys: a teacher never sees a family's number, account handle, deals or
money, whatever the keys say.

## 6. The inbox (one inbox for every role)

- Channel filter (all, WhatsApp, Instagram, Facebook) and a channel badge on every row.
- Tabs per role:
  - Admin: «الكل», «غير مسندة», «محادثاتي», with a «الفريق الآن» strip (each person's open
    chats and presence, the unassigned count and the oldest unanswered wait) and a filter by
    person.
  - Sales: «محادثاتي», «غير مسندة», «الكل».
  - Teacher: «محادثات طلابي» only.
- On the phone every tab has the search box under the header, over every chat the viewer may read
  (names, numbers and message text; a teacher never by number), and admin and sales have the «محادثة
  جديدة» button. A role preview has neither.
- A chat has its status bar, internal notes and presence however it is opened: from a tab, a search,
  a notification, a link or another screen's chat button. A chat with no message yet has none, and a
  role preview shows them only for the chats opened from its own list.
- Status: open, waiting, snoozed, closed. Assign and reassign. Auto-assign by turns, using the sales
  auto-assign setting; «متاحة لاستلام محادثات جديدة» per person.
- Internal notes in the chat, in their own colour, with @ mentions. A note is never sent and never
  forwarded.
- «يشاهد هذه المحادثة الآن» from presence. Unread counts per person.
- The reply-window hint: hours left, then template only after 24 h.
- The «/» quick-reply menu, and an AI suggestion when the AI section is on.
- Copy:
  - One tap copies with a «تم النسخ» toast.
  - «تحديد جزء من النص» keeps today's sheet for copying part of a message.
- «تحديد عدة رسائل»:
  - Copy several messages as one text, with sender and time.
  - Forward several (text, voice notes, media) to up to 5 chats.
  - Chats past 24 h cannot be picked, and say why. Notes are left out.
- Composer:
  - The text box is full width on its own row.
  - It grows with the text and never shows an inner scrollbar.
  - The tools row sits under it: emoji, quick replies, attach, AI suggestion, send.
  - Reply and note tabs, and a full-screen editor.
  - On the phone it is one kit field built on `@expo/ui`: SwiftUI `TextField axis="vertical"`
    with no line cap, and Compose `TextField` on Android. It replaces `ComposerInput` and
    `ComposerPill`, which break on long text.
- Phone list: a compact density switch, saved per device (rows 56 instead of 76, the meta line
  hidden, the reply-deadline chip kept).
- «معاينة كـ»: an admin previews the inbox as sales or as a teacher.
- Contact panel: linked channels, tags, fields, notes, deals, lessons. Sales actions are hidden from
  teachers.

## 7. Channels

- Instagram and Messenger get their own drivers beside `meta`, `kapso` and `crm`, and share one Meta
  webhook. The account is chosen on «القنوات» through the Meta business login. A channel stays
  off until it is connected and Meta app review has granted `instagram_business_manage_messages` /
  `pages_messaging`.
- Reply window: 24 hours after the customer's last message. A 7-day window (the `HUMAN_AGENT` tag)
  is for replies a person writes, never for automations. It has its own setting, off until Meta
  grants it.
- Broadcasts: WhatsApp approved templates only.
- The notifications line moves to Meta directly before the CRM is turned off (the code was merged
  in #622; only the switch is left).

## 8. Other sections (one paragraph each, detailed in the plan)

- **Contacts:**
  - Saved views, filters (tag, channel, stage, owner, custom field) and bulk actions (tag,
    assign, add to a list, merge duplicates, broadcast).
  - A CSV import wizard (upload, map columns, duplicate rule, summary). Phones are normalised
    to E.164, and rows that need review are held back.
- **Pipeline:** a board and a list. The stage source is a setting: lead statuses (default) or
  custom pipelines. Moving a card on lead statuses changes the lead status. The phone view shows
  all stages as scrollable chips.
- **Broadcasts:** a wizard (audience → template and variables → review → send or schedule). It
  excludes people who opted out and people already messaged by the same broadcast, sends through
  the existing send queue with a daily cap, and keeps a report per recipient.
  People read it as «الحملات»; the decided rules, the screens and the tests are in
  `docs/77-crm-campaigns-plan.md`.
- **Automations:**
  - Triggers: tag added, new message, stage changed, a time.
  - Steps: wait, send, condition with branches, add or remove a tag, assign, stop.
  - Free text is allowed only inside the 24-hour window. A step that may fall outside it must
    use an approved template, and the builder warns about it.
  - Quiet hours apply, and an automation stops when the customer replies. Runs are idempotent
    through `dedup_key`.
- **AI:** the mode is off, drafts or auto-reply (default off). The provider and key live in
  «التكاملات» (Claude or OpenAI); the key is never shown. The knowledge base is the source of
  answers. Auto-reply has a cap, hours and a handoff.
- **Dashboard:** open, unassigned, first-reply time, conversions from chat, daily volume by
  channel, reply time per person, and contacts per stage. Every chart also has a table view.
- **API and webhooks:** keys are hashed and shown once. Outgoing webhooks sign each delivery and
  retry through the outbox.

## 9. Migration from the CRM database

The existing importer is extended to run again safely and to copy only what changed
(`import_items` keyed by source table and id). The CRM database is read only.

| CRM | Count (2026-12-18) | Platform |
|---|---|---|
| contacts | 1,506 | `contacts` + identities, matched to leads, guardians and teachers by phone |
| conversations | 1,043 (9 assigned) | `conversations`, assignees matched to profiles by email |
| messages | 11,727 | `messages` (only the ones not yet copied), media through `CrmMediaCopyJob` |
| reactions | 264 | `messages.their_reaction` / `our_reaction` |
| tags, contact_tags | 13, 1,327 | `tags`, `contact_tags` |
| custom fields | 3 | `custom_fields` |
| templates | 28 | matched to `message_templates` by name, the rest added |
| quick replies | 5 | `saved_replies` |
| pipelines, stages | 2, 10 | custom pipelines (the default source stays lead statuses) |
| broadcasts, recipients | 3, 67 | history, read only |
| automations, steps | 8, 20 | `automations`, all imported **off** |
| profiles | 7 | matched to existing accounts by email; no new roles |

Not copied: automation logs (3,391, kept in a backup schema), API keys (3) and the webhook (1),
which are issued again. Order: a dry run with a count report → staging → production only with the
owner's go, outside lesson hours. The 3 automations that were active are checked against the 24-hour
rule, reported in a short note, then turned on.

## 10. Cut-over

1. Move the notifications line off the CRM (§7).
2. Copy the last changes (delta run).
3. Turn off the CRM's automations, then turn on the imported ones that were checked.
4. Point the Meta webhooks at the platform outside lesson hours.
5. Keep the CRM running read only for 2 weeks, then archive it.

## 11. Phases (each covers web and phone, green CI and a design review)

1. Foundation: `conversations`, `contacts`, identities, `wa_numbers.channel`, the permission keys,
   the section switches and «أقسام التواصل».
2. Inbox: per-role tabs and the admin strip, statuses, assignment, notes, reads, copy, multi-select,
   the new composer, compact view, «معاينة كـ».
3. Contacts: tags, fields, views, bulk actions, CSV import, merging.
4. Instagram and Messenger drivers and «القنوات».
5. Pipelines and deals.
6. Broadcasts.
7. Automations. The CRM's 3 active automations come first.
8. AI replies and the knowledge base.
9. Dashboard, API keys and outgoing webhooks. Then the import (§9) and the cut-over (§10).

Mobile ships by OTA where it can: `expo-clipboard` and `@expo/ui` are in the staff build. The family
app has no clipboard module, so its one-tap copy waits for its next store build.

## 12. Risks

- The phone-to-conversation switch touches every chat query. Mitigation: parity views and a
  read-path flag, old routes kept, one switch at a time.
- Meta app review for Instagram and Messenger takes time and may be refused. Those sections stay
  locked; nothing else depends on them.
- The imported free-text automation steps break the 24-hour rule. They are imported off and the
  builder marks them until a template is chosen.

## 13. Design

- The canvas: <https://claude.ai/artifact/LyBVd33TvsyCAowBtffTFA> (private to the owner).
- A copy of its boards: `docs/design/crm/*.dc.html` (HTML with a small script per board). They are
  the source of truth for layout and wording. The admin view is the default of the inbox boards.

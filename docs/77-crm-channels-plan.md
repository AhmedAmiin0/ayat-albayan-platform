# 77 · The CRM inside the platform: build plan (phase 4, Instagram and Messenger)

> Executors: build task by task, test first (rule 14). Read docs/77 §4, §5, §6, §7, §11,
> `docs/19-messaging-drivers.md` («Webhook», «Keys», «Local and e2e») and the board
> `docs/design/crm/Channels.dc.html` (layout only). Code references: `api/`, `C/` =
> `api/messaging/numbers/crm/`, `S/` = `api/messaging/whatsapp/sender/`, `W/` =
> `api/messaging/webhook/`, `web/`, `phone/`, `mig/`, `shared/`, `cc/`. **(new)** = this plan
> creates it; **(base)** = `lane/crm-base` (read at `9a450f71f1`).

**Goal:** Instagram and Messenger chats beside WhatsApp, behind `crm_instagram_enabled` and
`crm_messenger_enabled` (exist, off, locked until an account is connected): one signed Meta webhook
entrance, a channel driver, and a `messages` row without a phone that no WhatsApp path ever reads.

## Left out

- Any advertisement on these channels (campaigns, automations, API templates): Meta allows none.
- Reactions, edits, voice notes, forwarding, calls, templates, search, retry from a bubble.
- Joining two people by a matching name or handle: a person merges contacts, never the code.
- The Meta business login inside the platform, and «القنوات» on the phone: the owner connects at
  Meta and enters the ids and the token on the web (docs/77 §7 and §11 ask for both: an owner
  question). The phone gets the channel lists and chats.
- Instagram Login (graph.instagram.com, its own app secret): only the Page-linked Instagram account
  through the same Meta app and Facebook Login.

## Decided rules, with the reason

1. **One entrance.** `POST /webhooks/whatsapp` (`W/shared/webhook.routes.ts:13-20`) checks
   `X-Hub-Signature-256` against every app secret first (`W/webhook.controller.ts:34-68`,
   `W/parse/webhook.signature.ts`). Then a zod envelope (`metaEnvelopeSchema { object, entry }`,
   **(new)**) and a lookup on `object`: `whatsapp_business_account` → today's
   `WebhookService.handle`, unchanged; `instagram` or `page` → `ChannelInbound` **(new)**; any other
   → 200, logged by count. `GET` keeps `verifyChallenge`. Reason: one URL, one signature rule.
2. **The driver.** WhatsApp's `WhatsappClient` (`api/messaging/whatsapp/whatsapp.types.ts:89-121`)
   is about templates and lines, so these channels get their own port, as docs/77 §7's «own
   drivers»: `channel-client.port.ts` **(new)** (`sendText({ account, recipient, text, tag? })`,
   `profile(account, id)`, `access(account)` → granted permissions and webhook subscription),
   adapters `channel-client.messenger.adapter.ts` and `…instagram.adapter.ts` over
   `common/infra/http/http.ts` (a profile per channel, as the meta driver), and a registry keyed by
   channel, as `CLIENTS` keys the WhatsApp drivers
   (`api/messaging/whatsapp/client-factory.ts:14-29`). Base URL `WA_API_BASE`, so `tools/wa-stub`
   answers in tests. A timeout is `uncertain`, never sent again.
3. **Accounts in their own table, not `wa_numbers`.** `crm_channel_accounts` **(new)**. A
   `wa_numbers` row with a null `phone_number_id` would enter the routing overlay
   (`common/configuration/integrations/numbers-overlay.ts:48`), the chat line's pool
   (`numbers.repo.ts`), the health, template and token-expiry jobs and the numbers page's schema
   (`shared/messaging/numbers/admin/number-view.schemas.ts:50`). The unused `wa_numbers.channel`,
   `page_id` and `ig_user_id` columns stay unread; docs/77 §4 changes in Task 8 (owner question).
   One reader changes: `CrmSectionsRepo.connected()` (`C/sections/crm-sections.repo.ts`) reads the
   new table: a channel is connected when one of its accounts is enabled and holds a token. The
   account form lists only `wa_meta_apps` rows linked to an enabled WhatsApp number, whose app
   secret the signature check already holds (`W/shared/webhook.config.ts:29-33`); else every body
   would be 401. The token is Vault's `crm_channel_account:<id>:access_token`, written once through
   a write-only field, never read back to a screen, read only by the channel adapters.
4. **A message without a phone.** `messages.channel` (text, default `'whatsapp'`, exists,
   `mig/20261001000072_messages.sql:10`) gets `check (channel in ('whatsapp','instagram',
   'messenger'))`, `check (channel <> 'whatsapp' or phone_e164 is not null)`, `check (channel =
   'whatsapp' or conversation_id is not null)`; `messages.number_id` stays null for them and
   `conversations.channel_account_id uuid` **(new)** names the account. Meta's message id goes in
   `wa_message_id` (unique). The not null on `phone_e164` is dropped last (Task 3).
5. **Window.** 24 hours from the person's last inbound row of that conversation, read from
   `messages` by `messages_conversation_inbound_idx` (`mig/20261227000100_inbox_tables.sql:85-87`),
   not from a summary. `crm_channels_human_agent` **(new, bool, off, group `crm_connections`, owned
   by `crm_sections` in the per-key map of `packages/settings/src/ownership.ts`)** lets a text a
   staff member writes (`created_by` set, no `origin_kind`) go up to 7 days with the `HUMAN_AGENT`
   tag; never for a job.
6. **People.** A new sender id makes one conversation (`unique (channel, external_id)`), one contact
   and one `contact_identities` row through `crm_channel_conversation_ensure(p_channel,
   p_external_id, p_account)` **(new)**; the name comes later from `profile()`. Two contacts become
   one only by `crm_contacts_merge`.
7. **Off means nothing enters.** While a channel's switch is off (stamping only
   `crm_channel_accounts.last_event_at`, so the «last event» check can turn green), its bodies are
   answered 200 and dropped (counted), its routes answer 404, its jobs return. No contact, chat or
   row appears while off.
8. **Separate lists, separate views.** Channel chats never enter today's thread lists, caches,
   phone store or sync (all keyed by phone, `threadKeySchema`,
   `shared/messaging/chat/thread-ref/thread-ref.schemas.ts:13`), nor the CRM inbox page
   (`crmInboxRowSchema.thread` is a non-null thread key,
   `shared/messaging/chat/crm/inbox/contracts/inbox-list.schemas.ts:35`). They have their own list
   route and their own chat view; the inbox's channel filter shows them under «إنستغرام» and
   «فيسبوك», and «الكل» shows WhatsApp with a strip «رسائل إنستغرام وفيسبوك غير المقروءة: {n}»
   (`GET /crm/inbox/channels/unread` → `{ instagram, messenger }`).
   Reason: one null thread key would fail the page of every installed phone.
9. **Echoes.** An echo (`is_echo`) whose `app_id` is the academy's Meta app is ignored (the row
   exists); an echo from Meta's own inbox is stored as an outbound row (checked against the stub;
   Meta's field unchecked).
10. **Staging.** While `WA_ALLOWED_RECIPIENTS` is set, channel sends go only to ids in
    `CHANNEL_ALLOWED_IDS` (new env, empty = none).

## Every reader of `messages.phone_e164`, and what an empty one does

Read on develop `c0c0dd67` and `lane/crm-base` `9a450f71f1`. «Guard» = skip a row whose phone is
null (or `channel <> 'whatsapp'`). Task 2 makes every change before Task 3 drops the not null.

**SQL**

| Reader                                                                                                                                                                                                                                                                                                                                      | Today                                        | With an empty phone                                                                                | Change                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| column `e164 not null` (`20261001000072:11`)                                                                                                                                                                                                                                                                                                | refuses null                                 | —                                                                                                  | drop not null last                                                  |
| 8 indexes leading with the phone (`messages_phone_idx`, `_unread_idx` `…0142:33,37`; `_inbound_phone_number_idx` `20261024000633:61`; `_reply_waiting_idx` `20261031000995:17`; `_family_read_idx` `20261106001100:31`; `_app_send_idx` `20261106000600:20`; markers `20261030000992:46`; `_conversation_missing_idx` `20261222000100:109`) | key or filter                                | stored, never matched                                                                              | none                                                                |
| RLS `messages_sales_read` (`20261001000187:55`); `messages_admin_read` (`20261001000072:40`)                                                                                                                                                                                                                                                | phone in scope; admin all                    | hidden from sales; an admin token could read it                                                    | none (no client reads `messages` directly)                          |
| `messages_link_reply` (`20261025000690:38-50`)                                                                                                                                                                                                                                                                                              | quoted row by phone                          | reply link lost                                                                                    | by `conversation_id` when null                                      |
| `messages_link_waiting_replies` (`20261031000995:20-38`), `messages_reaction_failed` (`20261028000930:101-122`), `messages_markers_on_insert` / `message_markers_apply` (`20261030000992:50-127`)                                                                                                                                           | WhatsApp only                                | called with null                                                                                   | guard                                                               |
| `teacher_unread` (`0930:85`)                                                                                                                                                                                                                                                                                                                | teachers' phones                             | never asked                                                                                        | none                                                                |
| summary triggers and `thread_summary_recompute` (`20261028000921:95`, `20261229000620:102,124`, base `…300:103`)                                                                                                                                                                                                                            | skip null already                            | nothing                                                                                            | none; channel rows feed `crm_channel_summaries`                     |
| `messages_conversation_fill` (`20261222000110:137-159`)                                                                                                                                                                                                                                                                                     | overwrites `conversation_id` on every insert | **the entrance's id replaced by `crm_conversation_ensure(null)`, then the check fails the insert** | `return new` before the assignment when null                        |
| `crm_inbox_status_follow` (newest base `…400`)                                                                                                                                                                                                                                                                                              | lock by phone                                | no lock                                                                                            | guard: a channel row's status follows in the sorted channel trigger |
| `inbox_broadcast_changed` / `_updated` (`20261107000500:105,127`, base `…400:65,89`)                                                                                                                                                                                                                                                        | `phone_e164 is not null` already             | nothing sent                                                                                       | none; channel rows: event `conversation.message_added`              |
| `messages_record_tombstones` (newest base `…400`)                                                                                                                                                                                                                                                                                           | `message_tombstones.phone_e164 not null`     | **a delete fails**                                                                                 | guard                                                               |
| `search_messages` (`20261106000400:85-86`)                                                                                                                                                                                                                                                                                                  | `not (phone = any(p_hide))`                  | **returned to an admin with an empty hide list; the page's E.164 schema fails**                    | `m.phone_e164 is not null`                                          |
| `v_threads`, `v_chat_list_threads` (`20261106001100:153-174`)                                                                                                                                                                                                                                                                               | `thread_summaries`                           | never seen                                                                                         | none                                                                |
| `v_thread_numbers` (`20261024000633:52-56`)                                                                                                                                                                                                                                                                                                 | groups by phone                              | a null group                                                                                       | `where phone_e164 is not null`                                      |
| `crm_conversation_parity` (`20261229000180:15-56`)                                                                                                                                                                                                                                                                                          | WhatsApp by phone                            | may count channel chats                                                                            | confirm `channel = 'whatsapp'`                                      |
| `crm_inbox_page` (`20261229000150:66-116`), `crm_inbox_queue` (`20261227000130:138`), `crm_inbox_assign_queue`, `crm_inbox_seers` (`20261227000140:64,190`)                                                                                                                                                                                 | from `thread_summaries`                      | never seen                                                                                         | none (rule 8); `crm_channel_page`, `crm_channel_assign_queue`       |
| `crm_contacts_visible` (`20261229000150:120-159`)                                                                                                                                                                                                                                                                                           | owner by conversation, `last_at` by phone    | no `last_at`                                                                                       | `last_at` from channel summaries                                    |
| backfill, `crm_contact_chat_ensure`, `crm_phone_links`, merge locks (`20261229000165:48`, `…170:180`)                                                                                                                                                                                                                                       | WhatsApp or identity ids                     | never null                                                                                         | none                                                                |

**API** (`api/messaging/` unless shown)

| Reader                                                                                                                                                                                                                                          | Today                                         | With an empty phone                           | Change                                       |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | --------------------------------------------- | -------------------------------------------- |
| `S/sender.due.ts:48,68,92`, `S/sender.repo.ts:80`, `S/drain/drain-lanes.ts:81`, `S/message.dispatch.ts:70-141`                                                                                                                                  | claims every queued row, `to: row.phone_e164` | **sent by WhatsApp to null**                  | `channel = 'whatsapp'` on every read         |
| `S/drain/relane.repo.ts`, `S/hold/payment-hold.repo.ts:39-59`, `whatsapp/gate/send-gate.ts:64-70`                                                                                                                                               | bulk updates and counts of queued rows        | moved, held or counted                        | `channel = 'whatsapp'`                       |
| `voice-dispatch.ts`, `crm-sent-template.ts`, `S/pace/`, `staff-at-send.ts`, `send-stale.ts`, `pause/failure-push.ts`, `S/window/*`, reopen and app-send repos, `relay.repo.ts`, `code-send.ts`, `reminders/queued-row.ts`                       | rows the sender passed, or WhatsApp writes    | never reached                                 | none                                         |
| `whatsapp/messages/messages.repo.ts`, `messages.controller.ts` (retry, sent manually, hand off, cancel by id) and `message.mapper.ts:72,113`                                                                                                    | any row by id; `wa.me` from the phone         | a channel row retried by WhatsApp             | refuse a non-WhatsApp row, 409 `channel_row` |
| `W/inbound/*`, `W/shared/webhook.repo.ts:34,62,128`, quick reply, reaction, external, catch-up, manual echo, crm paths                                                                                                                          | WhatsApp inbound                              | never reached (rule 1)                        | none                                         |
| `outboundByWaId` (`W/shared/webhook.repo.ts:89`), `W/status/webhook.status.service.ts:72,76`                                                                                                                                                    | status by Meta id                             | a channel `mid` could match                   | select `channel`; skip non-WhatsApp          |
| `inbox/threads/store/*`, `threads.*`, `known-number.ts`, `thread-quotes.ts`, chat search, reactions, hide, correction, send audit, `thread-send.service.ts`, stickers, forward, inbound media, `inbox/delta/delta.repo.ts:30,57` (by one phone) | keyed by phone                                | never see channel rows                        | none                                         |
| `inbox/delta/sync.repo.ts:40-41,52`                                                                                                                                                                                                             | all rows when `phones` is null                | **ships a phoneless row to installed phones** | `phone_e164 is not null`                     |
| `own-numbers.ts:58`, `crm-inbox.repo.ts:32,59,91`, calls, `follow-ups.repo.ts:47`, `rating.controller.ts:44`, `alerts.repo.ts:135`                                                                                                              | WhatsApp                                      | never reached                                 | none                                         |

**Clients**

| Reader                                                                                                                                                                                                                                                       | With an empty phone                                                         | Change                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `shared` `threadKeySchema`, `thread-view.schemas.ts:54-57`, `message-view.schemas.ts:36`, `message-search.ts:23`, `crmInboxRowSchema` (`inbox-list.schemas.ts:19-35`)                                                                                        | never receive one (rule 8)                                                  | none; `channelRowSchema`, `channelMessageViewSchema` (new)                                 |
| `cc` `list-cache.ts:26-91`, `store-view.ts`, `provisional.ts`, `ticks/list-ticks.ts`, `calls/call-actions.ts`, `inbox/inbox-live.ts:43` (`changedPhone()`)                                                                                                   | never reached; a `conversation.message_added` kind is ignored by old builds | new keys in `cc/messaging/templates/crm/channels/`                                         |
| web `features/messaging/inbox` (`send-cache.ts`, `live-patch.ts`, `ThreadRow.tsx`, `ComposerPhone.tsx`, `MessageMedia.tsx`, `use-open-pdf.ts`, `format.ts`, `ThreadHeader*`, `CallEntry.tsx`, `use-whatsapp-send.ts`)                                        | never reached                                                               | none; a `ChannelChat` view reuses the bubble and composer parts with a narrowed props type |
| phone `inbox/thread/store/{store-write,store-change,store-guard}.ts`, `local/store-reader.ts`, `use-crm-inbox-list.ts`, `ThreadRow`, `CallEntry`, `use-whatsapp-send.ts`, `inbox/shared/format.ts`, `ForwardPicker`, `ShareChooser`, `SalesChatMoney.tsx:12` | never reached                                                               | none; channel screens read TanStack Query only                                             |
| family apps                                                                                                                                                                                                                                                  | none read it                                                                | none                                                                                       |

## Data (migrations: the first free numbers after develop's newest)

File rules as in the campaigns plan; load **supabase-postgres-best-practices** first.

- `…_channel_guards.sql`: the guarded bodies of the SQL table (newest bodies, base's where base
  changed them), `v_thread_numbers`, `search_messages`.
- `…_channel_tables.sql` **(new)**: `crm_channel_accounts (id uuid pk, channel text check in
  ('instagram','messenger'), label text 1–60, page_id text not null check '^[0-9]{1,32}$',
  ig_user_id text check '^[0-9]{1,32}$', meta_app_id uuid → wa_meta_apps on delete restrict,
  last_event_at, enabled boolean not null default false, checked jsonb, created_by, created_at,
  updated_at)`, unique `page_id` per channel and `ig_user_id`; Vault functions
  `crm_channel_token_set(p_id, p_token)`, `crm_channel_token_read(p_ids uuid[])`,
  `crm_channel_account_delete(p_id)` (Vault first), each revoked from `public, anon, authenticated`
  and granted to `service_role` only; `conversations.channel_account_id`; `crm_channel_summaries
  (conversation_id uuid pk → conversations on delete cascade, channel, last_message_id,
  last_direction, last_body text ≤ 300, last_media_mime, last_message_at, last_inbound_at,
  unread_count int, updated_at)`, index `(channel, last_message_at desc, conversation_id desc)`; a
  statement-level trigger `zz_messages_channel_summary` (insert, update, delete, transition tables,
  as `20261028000921`; named to fire after `thread_summaries_*`, so a statement takes phone keys,
  then channel keys): collects the conversation ids of phoneless rows, sorts them by `hashtext('c:'
  || id)`, locks `850` in that order, then refreshes the summary and does the inbox status follow
  for them (the per-row `crm_inbox_status_follow` skips phoneless rows, so no unsorted channel lock
  exists) and tells `conversation.message_added { conversation_id, message_id }` **(new event)**
  through `crm_inbox_tell` (`mig/20261227000140_inbox_writes.sql:76-77`; old phones ignore an
  unknown kind); display only (the window never reads it), errors become warnings.
  `crm_channel_conversation_ensure`, `crm_channel_page(p_viewer, p_channel, p_after_at, p_after_id,
  p_limit)` (keyset `(last_message_at, conversation_id)`), `crm_contacts_visible` by `last_at` from
  channel summaries, `crm_channel_assign_queue(p_limit)` (unassigned open channel chats for the
  inbox's auto-assign job; sales with `inbox.claim` see them in `crm_channel_page`). A partial index
  `messages (scheduled_for) where status = 'queued' and channel <> 'whatsapp'`: it matches no row at
  build but scans `messages` under SHARE; measured in CI over 50,000 rows, above 2 s it ships alone
  at a quiet hour (as the campaigns plan's index).
- `…_channel_checks.sql`: the three checks of rule 4, `not valid` (ACCESS EXCLUSIVE for a moment,
  `lock_timeout` 5 s), then `validate` (SHARE UPDATE EXCLUSIVE: writes go on).
- `…_phone_nullable.sql` (Task 3), alone: `alter table messages alter column phone_e164 drop not
  null`, metadata only, ACCESS EXCLUSIVE for a moment, `lock_timeout` 5 s, shipped as a deploy
  of its own outside lesson hours, so a timeout holds up no other migration; safe to run again.
- Rollback: set the not null again only when no phoneless row exists; old bodies back.

## Contracts (`shared/messaging/chat/crm/channels/` (new))

- `CHANNEL_KINDS` (`instagram`, `messenger`) and `ACCOUNT_CHECKS` (`account`, `app`, `ids`,
  `token`, `permissions`, `webhook`, `last_event`, `switch`): named `z.enum`s; `crmChannelRoutes`.
- `metaEnvelopeSchema`, `channelEventSchema` (`entry[].messaging[]`: `sender.id`, `recipient.id`,
  `timestamp`, `message { mid, text?, attachments?, is_echo?, app_id? }`, `read`, `delivery`),
  `z.object` (Meta adds fields); an unknown event is ignored.
- `channelAccountSchema`, `channelAccountsViewSchema`, `channelRowSchema { conversation_id, channel,
  name, last_body, last_message_at, unread_count, assignee_id }`, `channelMessageViewSchema` (no
  phone), `channelSendSchema { text }` (strict).

## Routes

| Route                                                                                | Right                                  | Answer and errors                                             |
| ------------------------------------------------------------------------------------ | -------------------------------------- | ------------------------------------------------------------- |
| `GET /crm/channels`                                                                  | `channels.manage`                      | accounts with their checks, WhatsApp lines as read-only cards |
| `POST /crm/channels/accounts`, `PATCH /:id`, `DELETE /:id`                           | `channels.manage`                      | 409 `id_taken`                                                |
| `PUT /crm/channels/accounts/:id/token`                                               | `channels.manage` and `settings.write` | 204; never answered back                                      |
| `POST /crm/channels/accounts/:id/check`                                              | `channels.manage`                      | the checks, through `access()`                                |
| `GET /crm/inbox/channels?channel=&cursor=`                                           | `inbox.read` and docs/77 §5 scope      | 404 while that switch is off                                  |
| `GET`, `POST /crm/inbox/channels/:conversationId/messages`, `GET …/media/:messageId` | `inbox.read` / `inbox.send`            | 409 `window_closed`; 404 off                                  |

## Jobs and events

- `ChannelInbound` stores one webhook body in one SQL call and returns.
- `CrmChannelSenderJob` **(new)** (`crm-channel-sender`, kicked by each channel send), every 10 s,
  `// poll: a row may wait for an account that failed`: claims queued channel rows by compare and
  set (as `S/sender.repo.ts`), sends through the port, stores the answer. Off (both switches):
  returns before any read of `messages`.
- `CrmChannelProfileJob` **(new)**, every 10 minutes, `// poll: Meta has no event for a name`. Off:
  returns.
- Live: `conversation.message_added` on `inbox:staff` (above), also in the event catalogue
  (`shared/schemas/events/events.schemas.ts`) and the api's `event-handlers.ts`, Task 4.

## Screens

- **«القنوات»** (web): `web/features/crm/channels/` (new; `features/crm/` and `(crm)/` are made by
  whichever CRM plan merges first), route `web/routes/admin/(crm)/channels.tsx`, nav in the admin's
  التواصل group. One card per account as the board: «متصل», or each missing check in words with its
  action («اختر تطبيق ميتا», «أدخل معرّف الصفحة», «أدخل رمز الوصول», «موافقة ميتا على صلاحية الرسائل
  لم تصل», «لم يصل أي حدث من ميتا بعد», «شغّل القسم من «أقسام التواصل»»); the window box. Kit:
  `Page`, `StatusChip`, `Dialog`, `FormAlert`.
- **Inbox** (web and phone): the «إنستغرام» and «فيسبوك» filters, the strip of rule 8, a
  `ChannelChat` view (bubbles, text composer, window hint, no number, no call, no templates). Phone:
  `phone/inbox/leads/channels/` (new), read through TanStack Query.
- States: off (no request), no right, loading, error with retry, no account yet, offline.

## Words

«القنوات» · «إنستغرام» · «فيسبوك ماسنجر» · «متصل» · «غير متصل» · «ربط إنستغرام» · «ربط الصفحة» ·
«أدخل رمز الوصول؛ لن يظهر بعد حفظه» · «تنتهي نافذة الرد بعد {time}» · «انتهت نافذة الرد: لا يُرسل
شيء حتى يكتب العميل» · «يُسمح للموظفين بالرد حتى 7 أيام» · «رسائل إنستغرام وفيسبوك غير المقروءة:
{n}» · the checks above. Board text to change: «المفاتيح تُحفظ في «التكاملات»» → «الرمز يُحفظ مخفيًا
ولا يظهر في أي صفحة».

## Tasks (in order; each test first)

1. **Plan** (this file). Done.
2. **Guards.** `mig/…_channel_guards.sql`; the API filters of the table (sender reads, relane,
   payment hold, send gate, sync, status, the by-id message actions). SQL spec
   `e2e/tests/messaging/crm-channel-guards.sql.spec.ts` (new): inside one transaction that drops the
   not null and rolls back, a phoneless insert, update and delete pass every trigger, and every
   reader behaves as «Change» says. Failing first. Needs: nothing; safe alone.
3. **Tables, checks, nullable.** `…_channel_tables.sql`, `…_channel_checks.sql`, then
   `…_phone_nullable.sql`; `packages/db/src/types.ts` (`phone_e164: string | null`; the compiler
   then lists every TypeScript reader, each already guarded or never reached). Needs: 2 on develop.
4. **Shared and settings.** Contracts, the setting with its owner, i18n, builders
   `aChannelAccount()`, `aChannelMessage()`. Needs: nothing.
5. **wa-stub.** `tools/wa-stub/src/providers/channels.ts` (new): `POST /{id}/messages`, `GET
   /{id}/subscribed_apps`, `GET /me/permissions`, `GET /{user-id}`; `POST /__stub/channel-inbound {
   object, account, sender, text, echo? }` forwards a signed webhook (`webhook.ts`). Needs: nothing.
6. **API.** `C/channels/{inbound,accounts,client,sender,chat,access}/` (new; controllers are Nest
   modules), the lookup in `W/webhook.controller.ts`, `CrmSectionsRepo.connected()`. Failing
   first: a bad signature 401 for every object; an unknown object 200; an inbound text makes one
   conversation, contact and identity; a body while off stores nothing; a send after 24 hours 409;
   with the setting on, a staff text at day 6 carries the tag, a job's never; a timeout `uncertain`;
   an own echo ignored. Needs: 3–5 and the foundation's `queueChatMessage` with the corrections.
7. **Client core, web, phone.** Channel lists, `ChannelChat`, «القنوات». Design review. Needs: 6.
8. **Ship.** Browser spec `e2e/tests/messaging/crm-channels.spec.ts` (stub: inbound, reply, window
   closed, the checks), areas, pictures; docs/77 §4 and §7 updated (accounts table, lists).

## Tests

- **Unit, property, mutation:** the window and the 7-day rule; the object lookup; the checks'
  words; the echo rule. Stryker on the window and check logic.
- **SQL, two connections:** a channel row and a WhatsApp row in one statement and in two at once (no
  40P01); one `mid` twice → one row; EXPLAIN of `crm_channel_page` and the sender's claim.
- **http per role:** «القنوات» and the token route per right; channel lists and chats for admin,
  sales with and without `inbox.read_all`, assistant, teacher (none).
- **e2e:** Task 8, stub only; no Meta login anywhere.

## With the switch off

Its chats hidden, its routes 404, bodies dropped, its jobs idle. Tasks 2–3 change no answer of
today's inbox, so they act whatever the switches say.

## What can start when

Today: Tasks 1, 2, 4, 5. After Task 2 is on develop: 3. After the foundation's `queueChatMessage`:
6, then 7 and 8. The campaigns, automations and phase 5 are not needed.

## Corrections to the foundation

1. `queueChatMessage` takes `conversationId` as well as `contactId`, for a channel address.
2. It refuses `origin.kind` `broadcast`, `automation` and an `api` template on `instagram` and
   `messenger`, reads the window per conversation for them, and writes `channel` and a null phone.

## What the owner does at Meta (unchecked: Meta's documentation was out of this session's reach)

1. In the business portfolio that owns the WhatsApp app: the academy's Facebook Page, and the
   Instagram professional account linked to that Page.
2. In the same Meta app (a row of `wa_meta_apps`): add Messenger and Instagram; subscribe the app's
   webhook (the WhatsApp callback URL and verify token) to the Page's and the account's `messages`
   field and echoes.
3. App review for advanced access: Messenger `pages_messaging` (with `pages_manage_metadata`,
   `pages_show_list`); Instagram `instagram_manage_messages` with `instagram_basic` (Facebook
   Login); the `HUMAN_AGENT` tag has its own review.
4. A long-lived Page access token (a system user's), entered once on «القنوات».

## Folder counts

`W/` 12 folders (none added; only `webhook.controller.ts` changes); `C/channels/` 6 folders,
`tests/`, `index.ts`; `tools/wa-stub/src/providers/` 6 files (+1); `web/features/crm/` +1;
`web/routes/admin/(crm)/` +1 file; `phone/inbox/leads/` +1.

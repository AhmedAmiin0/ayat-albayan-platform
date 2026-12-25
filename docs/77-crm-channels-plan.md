# 77 · The CRM inside the platform: build plan (phase 4, Instagram and Messenger)

> Executors: build task by task, test first (rule 14). Read docs/77 §4, §5, §6, §7, §11,
> `docs/19-messaging-drivers.md` («Webhook», «Keys», «Local and e2e») and the board
> `docs/design/crm/Channels.dc.html` (layout only). Code references: `api/`, `C/` =
> `api/messaging/numbers/crm/`, `S/` = `api/messaging/whatsapp/sender/`, `W/` =
> `api/messaging/webhook/`, `web/`, `phone/`, `mig/`, `shared/`, `cc/`. **(new)** = this plan
> creates it; **(base)** = `lane/crm-base`.

**Goal:** Instagram and Messenger chats in the same inbox as WhatsApp, behind
`crm_instagram_enabled` and `crm_messenger_enabled` (exist, off, locked until an account is
connected): one signed Meta webhook entrance, a channel driver beside the WhatsApp ones, and a
`messages` row without a phone.

## Left out

- Any advertisement on these channels (campaigns, automations, API sends with a template): Meta
  allows none; `queueChatMessage` refuses them (correction 2).
- Reactions, edits, voice notes, forwarding to or from a channel chat, calls, templates, search of
  channel messages: later, one at a time.
- Joining two people by a matching name or handle: a person joins contacts (merge), never the code.
- The Meta business login inside the platform: the owner connects at Meta and enters the ids and the
  token (the last section). The phone shows channel chats but has no «القنوات» page.

## Decided rules, with the reason

1. **One entrance.** `POST /webhooks/whatsapp` (`W/shared/webhook.routes.ts:13-20`) already checks
   `X-Hub-Signature-256` against every app secret (`W/webhook.controller.ts:34-68`,
   `W/parse/webhook.signature.ts`). After that check, a lookup on `body.object` sends
   `whatsapp_business_account` to today's `WebhookService.handle` unchanged and `instagram` or
   `page` to `ChannelInbound` **(new)**; any other object is answered 200 and logged by id only.
   `GET` keeps `verifyChallenge`. Reason: one URL in the Meta app, one signature rule.
2. **The driver.** A port `channel-client.port.ts` **(new)** (`sendText({ account, recipient, text,
   tag? })`, `profile(account, id)`, `access(account)` → granted permissions and webhook
   subscription), adapters `channel-client.instagram.adapter.ts` and `…messenger.adapter.ts` over
   the api's one outbound client (`common/infra/http/http.ts`, a profile per channel like the meta
   driver's), and `channel-client.registry.ts` keyed by channel, as `CLIENTS` keys the WhatsApp
   drivers (`api/messaging/whatsapp/client-factory.ts:14-29`). The base URL is `WA_API_BASE`, so
   `tools/wa-stub` answers in tests. A timeout is `uncertain` and never sent again, as for WhatsApp.
3. **Accounts** are `wa_numbers` rows with `channel` `instagram` or `messenger`
   (`mig/20261222000100_crm_conversations.sql:112-122`: `page_id`, `ig_user_id`, unique), `purpose
   'chat'`, `meta_app_id` set. `phone_number_id` is null for them only: a check `(channel =
   'whatsapp') = (phone_number_id is not null)` added not valid, validated, then the not null
   dropped. The token is Vault's `wa_number:<id>:access_token` (`wa_number_access_tokens`,
   `mig/20261217000100_wa_meta_apps.sql:128`), written once by the owner through a write-only field
   and the existing setter (`numbers/config/numbers.secrets.ts`); never read back to a screen.
4. **A message without a phone.** `messages.channel` (text, `'whatsapp'` default, exists,
   `mig/20261001000072_messages.sql:10`) gets `check (channel in ('whatsapp','instagram',
   'messenger'))`; `check (channel <> 'whatsapp' or phone_e164 is not null)`; `check (channel =
   'whatsapp' or conversation_id is not null)`; each added not valid, then validated; only after
   every reader below is ready, `alter column phone_e164 drop not null`. Meta's message id goes in
   `wa_message_id` (unique already). `number_id` is the account row.
5. **Window.** 24 hours from the person's last message in that conversation
   (`crm_channel_summaries.last_inbound_at`). A setting `crm_channels_human_agent` **(new, bool,
   off, group `crm_connections`)** allows a text a staff member writes (`created_by` set, no
   `origin_kind`) up to 7 days, sent with the `HUMAN_AGENT` tag; never for any job.
6. **People.** A new sender id makes one conversation (`unique (channel, external_id)`), one contact
   and one `contact_identities` row through `crm_channel_conversation_ensure(p_channel,
   p_external_id, p_account)` **(new)**; the name comes later from `profile()`, best effort. A
   contact may hold several addresses; two contacts become one only by `crm_contacts_merge`.
7. **Who sees.** As today's inbox: the conversation's assignee, `inbox.read_all`, the admin; a
   teacher never sees a channel chat (no teacher chat comes through these channels). RLS on
   `messages` hides a phoneless row from every token (`messages_sales_read` compares the phone);
   all reads go through `service_role` RPCs.
8. **Installed phones.** A list or live event with a phoneless row reaches only a client that asks
   for it (`channels=all` on the list route, a new live kind): old builds keep WhatsApp only.

## Every reader of `messages.phone_e164`, and what an empty one does

Read on develop `c0c0dd67` and `lane/crm-base` `084cdc3c87`. «Guard» = return or skip when the phone
is null. Task 2 makes every change here before Task 3 drops the not null.

**SQL**

| Reader                                                                                                                                                                                                                                                                                                                                         | Today                                        | With an empty phone                                                           | Change                                                   |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------- |
| column `e164 not null` (`20261001000072:11`)                                                                                                                                                                                                                                                                                                   | refuses null                                 | —                                                                             | drop not null last (rule 4)                              |
| 8 indexes leading with the phone (`messages_phone_idx` `…0142:33`, `_unread_idx` `:37`, `_inbound_phone_number_idx` `20261024000633:61`, `_reply_waiting_idx` `20261031000995:17`, `_family_read_idx` `20261106001100:31`, `_app_send_idx` `20261106000600:20`, markers `20261030000992:46`, `_conversation_missing_idx` `20261222000100:109`) | key or filter                                | null stored, never matched                                                    | none                                                     |
| RLS `messages_sales_read` (`20261001000187:55`)                                                                                                                                                                                                                                                                                                | phone in `my_sales_phones()`                 | row hidden from tokens                                                        | none (rule 7)                                            |
| `messages_link_reply` (`20261025000690:38-50`)                                                                                                                                                                                                                                                                                                 | quoted row by phone                          | reply link lost                                                               | match by `conversation_id` when null                     |
| `messages_link_waiting_replies` (`20261031000995:20-38`)                                                                                                                                                                                                                                                                                       | WhatsApp reopen                              | no match                                                                      | guard                                                    |
| `messages_reaction_failed` (`20261028000930:101-122`)                                                                                                                                                                                                                                                                                          | target by phone                              | no match                                                                      | guard                                                    |
| `teacher_unread` (`0930:85`)                                                                                                                                                                                                                                                                                                                   | teachers' phones                             | never asked                                                                   | none                                                     |
| `messages_markers_on_insert`, `message_markers_apply` (`20261030000992:50-127`)                                                                                                                                                                                                                                                                | markers by phone                             | called with null                                                              | guard                                                    |
| summary triggers (`20261028000921:105,112`), `thread_summaries_on_update` and `thread_summary_recompute` (newest: base `20261231000300`)                                                                                                                                                                                                       | lock `850, hashtext(phone)`, upsert by phone | **the lock is skipped and the upsert of a null key raises: the insert fails** | guard; channel rows feed `crm_channel_summaries`         |
| `messages_conversation_fill` (`20261222000110:137-159`)                                                                                                                                                                                                                                                                                        | finds or makes the conversation by phone     | **`crm_conversation_ensure(null)`**                                           | guard (the entrance sets `conversation_id`)              |
| `crm_inbox_status_follow` (newest: base `…400`)                                                                                                                                                                                                                                                                                                | lock by phone, status by conversation        | no lock                                                                       | lock key `coalesce(phone, 'c:' \|\| conversation_id)`    |
| `inbox_broadcast_changed`, `inbox_broadcast_updated` (newest: base `…400`)                                                                                                                                                                                                                                                                     | live event per phone                         | an event with a null phone                                                    | guard; channel rows send kind `channel_message` with ids |
| `messages_record_tombstones` (newest: base `…400`)                                                                                                                                                                                                                                                                                             | `message_tombstones.phone_e164 not null`     | **a delete fails**                                                            | guard                                                    |
| `search_messages` (`20261106000400:67-101`)                                                                                                                                                                                                                                                                                                    | by phones                                    | never found                                                                   | none (left out)                                          |
| `v_threads`, `v_chat_list_threads` (`20261106001100:153-174`)                                                                                                                                                                                                                                                                                  | `thread_summaries`                           | never seen                                                                    | none                                                     |
| `v_thread_numbers` (`20261024000633:52-56`)                                                                                                                                                                                                                                                                                                    | groups by phone                              | a null group                                                                  | `where phone_e164 is not null`                           |
| `crm_conversation_parity` (`20261229000180:15-56`)                                                                                                                                                                                                                                                                                             | compares by phone                            | could count channel chats                                                     | confirm `channel = 'whatsapp'`                           |
| `crm_inbox_page` (`20261229000150:66-116`)                                                                                                                                                                                                                                                                                                     | keyset on phone                              | channel chats absent                                                          | union `crm_channel_summaries` when `p_with_channels`     |
| `crm_contacts_visible` (`0150:120-159`), `crm_inbox_queue` (`20261227000130:138`), `crm_inbox_assign_queue`, `crm_inbox_seers` (`20261227000140:64,190`)                                                                                                                                                                                       | by phone                                     | channel chats unowned, never queued                                           | also by `conversation_id`                                |
| backfill `20261222000120`, `crm_contact_chat_ensure` (`20261229000130:38`), `crm_phone_links` (`20261222000110:30`), merge locks (`20261229000165:48`, `…170:180`)                                                                                                                                                                             | WhatsApp only, ran once, or identity ids     | never null                                                                    | none                                                     |

**API** (`api/messaging/` unless shown)

| Reader                                                                                                                                                                                                                                                                                     | Today                                                | With an empty phone                                                    | Change                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| sender reads `S/sender.due.ts:48,68,92`, `S/sender.repo.ts:80`, `S/drain/drain-lanes.ts:81` and `S/message.dispatch.ts:70-141` (`to: row.phone_e164`)                                                                                                                                      | claims every queued row                              | **a channel row would be sent by WhatsApp to null**                    | every WhatsApp read adds `channel = 'whatsapp'`; the channel sender claims the rest |
| `voice-dispatch.ts`, `crm-sent-template.ts`, `S/pace/`, `staff-at-send.ts`, `send-stale.ts`, `pause/failure-push.ts`, `S/window/*`, reopen and app-send repos, `relay.repo.ts`, `code-send.ts`, `reminders/queued-row.ts`                                                                  | act on rows the sender passed or write WhatsApp rows | never reached                                                          | none                                                                                |
| `W/inbound/webhook.inbound.ts:62-66`, `W/shared/webhook.repo.ts:34,62,128`, quick reply, reaction, external, catch-up, manual echo, crm paths                                                                                                                                              | WhatsApp inbound                                     | never reached (rule 1)                                                 | none                                                                                |
| `outboundByWaId` (`W/shared/webhook.repo.ts:89`) and `W/status/webhook.status.service.ts:72,76`                                                                                                                                                                                            | status by Meta id, phone for display                 | a channel `mid` could match                                            | select `channel`; skip non-WhatsApp                                                 |
| inbox thread reads (`inbox/threads/store/*`, `threads.repo.ts`, `threads.list.ts`, `threads-unread.repo.ts`, `threads.mapper.ts`, `known-number.ts`, `thread-quotes.ts`, chat search, reactions, hide, correction, send audit, `thread-send.service.ts`, stickers, forward, inbound media) | keyed by phone                                       | never see channel rows                                                 | none; channel chats use new routes                                                  |
| `inbox/delta/delta.repo.ts:30,57`, `inbox/delta/sync.repo.ts:40,60`                                                                                                                                                                                                                        | phones' sync by cursor                               | **a phoneless row reaches installed phones, whose schema needs E.164** | `channel = 'whatsapp'`                                                              |
| `messages/message.mapper.ts:72,113`                                                                                                                                                                                                                                                        | `wa.me` link                                         | never reached                                                          | none                                                                                |
| `numbers/own/own-numbers.ts:58`, `crm-inbox.repo.ts:91`, calls, `follow-ups.repo.ts:47`, `rating.controller.ts:44`, `alerts.repo.ts:135`                                                                                                                                                   | WhatsApp                                             | never reached                                                          | none                                                                                |

**Clients**

| Reader                                                                                                                                                                                            | With an empty phone                                 | Change                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `shared/messaging/chat/thread-ref/thread-ref.schemas.ts:13` (`threadKeySchema`), `thread-view`, `message-view`, `message-search` schemas                                                          | never receive one                                   | none; `conversationKeySchema` (new) for channel routes                                                                 |
| `cc` `list-cache.ts:28-91`, `store-view.ts:66,83`, `provisional.ts`, `ticks/list-ticks.ts`, `calls/call-actions.ts`                                                                               | a list key of null                                  | `rowKey(row) = row.phone ?? 'c:' + row.conversation_id`                                                                |
| web `inbox/api/send-cache.ts`, `list-ticks.ts`, `api.ts:119`, `live-patch.ts:57`                                                                                                                  | same                                                | `rowKey`                                                                                                               |
| web `ThreadRow.tsx:60`, `ThreadResults.tsx`, `ComposerPhone.tsx:128`, `MessageMedia.tsx:59`, `use-open-pdf.ts:22`, `format.ts:45`, `ThreadHeader*`, `CallEntry.tsx:42`, `use-whatsapp-send.ts:26` | route, send, files, number, calls, `wa.me` by phone | channel rows open `?conversation=<id>`, send and media by conversation, show the name and channel, no call, no `wa.me` |
| phone `SalesChatMoney.tsx:12`, the inbox through `cc`                                                                                                                                             | money by phone                                      | hidden for channel chats; the rest by `rowKey`                                                                         |
| family apps                                                                                                                                                                                       | none read it                                        | none                                                                                                                   |

## Data (migrations: the first free numbers after develop's newest)

File rules as in the campaigns plan. Load **supabase-postgres-best-practices** first.

- `…_channel_guards.sql`: the guarded bodies of the SQL table above, each from its newest body
  (base's where base changed it), and `v_thread_numbers`.
- `…_channel_tables.sql` **(new)**: `crm_channel_summaries (conversation_id uuid pk → conversations
  on delete cascade, channel, last_message_id, last_direction, last_body text check ≤ 300,
  last_media_mime, last_message_at, last_inbound_at, unread_count int not null default 0,
  updated_at)`, index `(last_message_at desc, conversation_id desc)`; trigger
  `messages_channel_summary` (after insert, update, delete; rows with a null phone only; lock `850,
  hashtext('c:' || conversation_id)`; any error a warning); `crm_channel_conversation_ensure`;
  `crm_inbox_page` with `p_with_channels boolean` (the old signature dropped, grants again); the
  queue, assign-queue, seers and visible functions by `conversation_id` too.
- `…_channel_checks.sql`: the `messages` and `wa_numbers` checks of rules 3–4, not valid, then
  validated (a SHARE UPDATE EXCLUSIVE lock: writes go on).
- `…_phone_nullable.sql` (Task 3): `alter table messages alter column phone_e164 drop not null`
  and the same for `wa_numbers.phone_number_id`; ACCESS EXCLUSIVE for a moment, `lock_timeout` 5 s.
- Rollback: set the not null again only when no phoneless row exists; restore the old bodies.

## Contracts (`shared/messaging/chat/crm/channels/` (new))

- `CHANNEL_KINDS` (`instagram`, `messenger`) from `conversationChannelSchema` (`@ab/catalog`),
  `ACCOUNT_CHECKS` (`row`, `app`, `ids`, `token`, `permissions`, `webhook`, `last_event`, `switch`).
- Meta's webhook bodies for `object: 'instagram' | 'page'`: `entry[].messaging[]` with `sender.id`,
  `recipient.id`, `timestamp`, `message { mid, text?, attachments?, is_echo? }`, `read`,
  `delivery`; zod with `z.object` (Meta adds fields), unknown events ignored.
- `channelAccountSchema`, `channelAccountsViewSchema` (each account with its checks), routes
  `crmChannelRoutes`; channel chat routes `GET /crm/inbox/conversations/:id/messages?cursor`, `POST
  …/messages { text }`, `GET …/media/:messageId`.

## Routes

| Route                                       | Right                                                    | Answer and errors                                          |
| ------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------- |
| `GET /crm/channels`                         | `channels.manage`                                        | accounts with their checks, WhatsApp lines too             |
| `POST /crm/channels/accounts`, `PATCH /:id` | `channels.manage`                                        | page id, IG user id, Meta app; 409 `id_taken`              |
| `PUT /crm/channels/accounts/:id/token`      | `channels.manage` and `settings.write`                   | 204; the token never answered back                         |
| `POST /crm/channels/accounts/:id/check`     | `channels.manage`                                        | the checks again (through `access()`)                      |
| channel chat routes                         | `inbox.read` / `inbox.send` and the chat rules of rule 7 | 404 while the channel's switch is off; 409 `window_closed` |

## Jobs and events

- The entrance stores inbound rows in one SQL call per webhook body and returns; echoes of messages
  sent from Meta's own inbox are stored as outbound rows.
- `CrmChannelSenderJob` **(new)** (`crm-channel-sender`, kicked by every channel send): claims
  queued rows with `channel <> 'whatsapp'` by compare and set (the sender's claim pattern,
  `S/sender.repo.ts`), sends through the port, stores the answer; a timeout is `uncertain`. `//
  poll: a row may wait for a failed account`.
- `CrmChannelProfileJob` **(new)**: names for new contacts, `// poll: Meta has no event for a name`.
- Live: kind `channel_message { conversation_id }` on the inbox channel; old phones ignore it.

## Screens

- **«القنوات»** (`web/features/crm/channels/` (new), route `web/routes/admin/(crm)/channels.tsx`,
  nav under the admin's التواصل group): one card per account, as the board: «متصل», or each missing
  check in words with its action («اختر تطبيق ميتا», «أدخل معرّف الصفحة», «أدخل رمز الوصول»,
  «موافقة ميتا على صلاحية الرسائل لم تصل», «لم يصل أي حدث من ميتا بعد», «شغّل القسم من «أقسام
  التواصل»»); the window box of the board. Kit: `Page`, `StatusChip`, `Dialog`, `FormAlert`.
- **Inbox:** the channel badge and filter of docs/77 §6; the channel chat opens with the same
  bubbles and composer (text only), no number, no call, no templates, the window hint per channel.
- States: off (no request), no right, loading, error with retry, no account yet, offline.

## Words

«القنوات» · «إنستغرام» · «فيسبوك ماسنجر» · «متصل» · «غير متصل» · «ربط إنستغرام» · «ربط الصفحة» ·
«أدخل رمز الوصول؛ لن يظهر بعد حفظه» · «تنتهي نافذة الرد بعد {time}» · «انتهت نافذة الرد: لا يُرسل
شيء حتى يكتب العميل» · «يُسمح للموظفين بالرد حتى 7 أيام» · the checks above. Board text to change:
«المفاتيح تُحفظ في «التكاملات»» becomes «الرمز يُحفظ مخفيًا ولا يظهر في أي صفحة».

## Tasks (in order; each test first)

1. **Plan** (this file). Done.
2. **Guards.** `mig/…_channel_guards.sql`; the sender's WhatsApp filter (`S/sender.due.ts`,
   `S/sender.repo.ts`, `S/drain/drain-lanes.ts`), the delta filter, the status skip; SQL spec
   `e2e/tests/messaging/crm-channel-guards.sql.spec.ts` (new): with a phoneless row inserted under
   a test-only relaxed column (a temp copy), every reader of the table behaves as «Change» says.
   Failing first. Needs: nothing. Safe alone: no phoneless row exists yet.
3. **Tables and checks.** `…_channel_tables.sql`, `…_channel_checks.sql`, then
   `…_phone_nullable.sql`; `packages/db/src/types.ts` (`phone_e164: string | null` for `messages`,
   which every TypeScript reader then handles: the compiler lists them). Needs: 2.
4. **Shared and settings.** The contracts, `crm_channels_human_agent`, i18n, builders
   `aChannelAccount()`, `aChannelMessage()`. Needs: nothing.
5. **wa-stub.** `tools/wa-stub/src/providers/channels.ts` (new): `POST /{id}/messages`, `GET
   /{id}/subscribed_apps`, `GET /me/permissions`, `GET /{user-id}` (name); `POST
   /__stub/channel-inbound { object, account, sender, text }` forwards a signed webhook
   (`webhook.ts`). Needs: nothing.
6. **API.** `C/channels/{inbound,accounts,client,sender,chat,access}/` (new; controllers are Nest
   modules), the lookup in `W/webhook.controller.ts`. Failing first: a bad signature 401 for every
   object; an unknown object 200; an inbound IG text makes one conversation, contact and identity;
   a send after 24 hours 409; with the setting on, a staff text at day 6 carries the tag, a job's
   never; a timeout `uncertain` and not sent again; 404 while off. Needs: 3–5 and the foundation's
   `queueChatMessage` with correction 2.
7. **Client core, web, phone.** `rowKey`, the channel chat, the badge and filter, «القنوات». Design
   review. Needs: 6.
8. **Ship.** Browser spec `e2e/tests/messaging/crm-channels.spec.ts` against the stub (inbound,
   reply, window closed, the page's checks), areas, pictures.

## Tests

- **Unit, property, mutation:** the window per channel and the 7-day rule; the object lookup; the
  checks' words; `rowKey`. Stryker on the window and check logic.
- **SQL, two connections:** an inbound channel row and a WhatsApp row at once; two inbound bodies
  with one `mid` → one row; the summary under a race; EXPLAIN of `crm_inbox_page` with channels.
- **http per role:** «القنوات» and the token route per right; channel chats for admin, sales with
  and without `inbox.read_all`, assistant, teacher (none).
- **e2e:** Task 8, stub only; no Meta login anywhere.

## With the switch off

A channel's switch off: its chats are hidden from lists and its routes 404; inbound rows are still
stored (nothing is lost while off) and nothing is sent. Tasks 2–3 act whatever the switches say:
they change no answer of today's inbox.

## What can start when

Today: Tasks 1, 2, 4, 5. After Task 2 is on develop: 3. After `lane/crm-base`'s `queueChatMessage`:
6, then 7 and 8. The campaigns, automations and phase 5 are not needed.

## Corrections to the foundation

1. `queueChatMessage` takes `conversationId` as well as `contactId`, to reach a channel address.
2. It refuses `origin.kind` `broadcast`, `automation` and an `api` template on `instagram` and
   `messenger`, and reads the window per conversation for them.

## What the owner does at Meta (unchecked: the session could not reach Meta's documentation)

1. In the business portfolio that owns the WhatsApp app: the academy's Facebook Page, and the
   Instagram professional account linked to that Page.
2. In the same Meta app (a row of `wa_meta_apps`): add Messenger and Instagram; subscribe the app's
   webhook (the WhatsApp callback URL and verify token) to the Page's and the account's
   `messages` field (and echoes).
3. App review for advanced access to the messaging permissions: for Messenger `pages_messaging`
   (with `pages_manage_metadata`, `pages_show_list`); for Instagram
   `instagram_business_manage_messages` (or `instagram_manage_messages` with `instagram_basic`,
   by login type); the `HUMAN_AGENT` tag has its own review.
4. A long-lived Page access token (a system user's), entered once on «القنوات».

## Folder counts

`W/` has 12 folders (no new one: only `webhook.controller.ts` changes); `C/channels/` 6 folders,
`tests/`, `index.ts`; `tools/wa-stub/src/providers/` 5 files (+1); `web/features/crm/` +1;
`web/routes/admin/(crm)/` +1 file.

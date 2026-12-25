# 77 · The CRM inside the platform: build plan (phase 9, dashboard, access keys, event delivery)

> Executors: build task by task, test first (rule 14). Read docs/77 §4, §5, §8, §11, the board
> `docs/design/crm/Dashboard.dc.html` (layout only) and the campaigns plan (rule 4, who never gets
> a message). Code references: `api/`, `C/` = `api/messaging/numbers/crm/`, `web/`, `phone/`,
> `mig/`, `shared/`, `cc/`, `common/` = `apps/api/src/common/`. **(new)** = this plan creates it;
> **(base)** = `lane/crm-base`; **(p5)** = phase 5; **(auto)** = the automations plan.

**Goal:** «لوحة التواصل» (`crm_dashboard_enabled`) shows how fast the team answers and where people
stand; «مفاتيح الربط» and «إرسال الأحداث» (`crm_api_enabled`) let another system read contacts and
chats, send through the platform and hear of events, without ever reaching a lesson message.

## Left out

- «اشتراكات بدأت من محادثة» (docs/77 §8 «conversions from chat»): no record ties a subscription to
  a chat; an owner question.
- Charts on the phone, dashboard export, ranges other than 7 and 30 days, custom pipeline stages.
- Keys on the phone, OAuth, per-key IP lists, writing contacts, tags or stages through the API.
- Message bodies, names or numbers in event delivery.

## Decided rules, with the reason

### Who (all three parts)

1. `crm.dashboard` and `api.manage` count only on an admin base role. Today only `mcp.use` is cut
   from other bases (`packages/catalog/src/permissions/catalog.ts:65`); that line becomes a named
   list `ADMIN_BASE_ONLY` **(new)** holding `mcp.use`, `crm.dashboard`, `api.manage`,
   `broadcast.send`, `automation.manage` and `channels.manage`. Reason: a sales-based custom role
   given `api.manage` could mint a key that reads every contact. SQL checks the same through
   `crm_inbox_scope(p_viewer, null)` (`base`, `role_id`) and `crm_inbox_holds(role_id, key)`.

### Dashboard

2. **Figures** (`GET /crm/dashboard?range=7|30&channel=&person=`), every answer with `server_now`.
   Days are academy days (`academyDayStart`, turning at 03:00); `7` is today and the 6 days before.
   - Open chats: `conversations.status in ('open','pending')`; «تنتظر ردًا منّا»: of those, the ones
     with an open wait (rule 3), read from the waits, not from `thread_summaries` (whose newest row
     and `last_inbound_at` include the `notifications` line).
   - Unassigned: open with `assignee_id` null; «أقدمها منذ»: the earliest start of an open wait
     among them.
   - New chats a day by channel: chats whose first message falls on that day, leaving out rows
     copied by the import (`import_items` by source table and id, `mig/20261001000160`) and slow
     rows. Not `conversations.created_at`, which the backfill and the import fill on one day.
   - First answer: the median of the period's answered waits (rule 3), in working minutes;
     «بلا رد» counts the waits never answered. `person` filters the answerer here and the assignee
     for open and unassigned.
   - Per stage: leads per `leads.status` (the board's stages), the academy's own numbers left out.
     Families are not in it: docs/77 §8 says «contacts per stage»; the owner may want students by
     status as a second chart (an owner question).
3. **A wait** starts at an inbound row on the chat line (WhatsApp only until the channels plan adds
   `crm_channel_summaries`) (not a reaction, not imported (`import_items`), not a teacher contact's
   chat, not the `notifications` line, where replies to lesson messages land) when no earlier
   inbound of that chat is still unanswered. It ends at the next outbound row with `created_by` not
   null, `sent_by_teacher_id` null, `deleted_at` and `hidden_at` null, status not `failed`,
   `origin_kind` null or `'answer'` **(base)**. The answerer is that row's `created_by`.
4. **Working hours**: new settings `crm_work_days` (`int_list`, strictly ascending, 0–6 with 0 =
   Sunday as in `extract(dow)`, `maxItems` 7, default all seven), `crm_work_start_hour` (`int`
   0–23, default 9) and `crm_work_end_hour` (`int` 1–24, default 21), start < end (the write route
   refuses otherwise; no overnight), `academy_timezone`. A new owned group `crm_dashboard`: its
   `SETTING_OWNERS` entry (`packages/settings/src/ownership.ts:5-12`), `REGISTRY_GROUP`
   (`value-groups/tests/registry.test.ts:8`), the count test (`value-groups.test.ts:8`, 26 owned →
   29), the layout and the values view. A stored day keeps the hours it was closed with.
5. **Two stores, one rule.** `crm_first_reply_rows(p_from, p_to, p_hours)` computes waits; the job
   closes yesterday into `crm_first_replies` and re-reads the still unanswered waits of the last 7
   days (an upsert that fills `answered_at` once); `crm_dashboard_days` marks closed days and holds
   their new chats. Today is computed live. Reason: past days do not change; today must be live.
6. **Charts:** at most 3 on the web (new chats a day `ColumnChart`, first answer per person
   `BarList`, leads per stage `BarList`), each with «عرض كجدول»; cards only on the phone.

### Access keys

7. **The key** (`crm_api_keys`): `ab_key_<8 lowercase letters or digits>_<43 base64url>`, parsed
   by `^ab_key_([a-z0-9]{8})_([A-Za-z0-9_-]{43})$`, sent as `Authorization: Bearer …`. Stored: the
   prefix (display only) and SHA-256 hex of the whole token; found by the hash alone (unique index),
   so the prefix leaks nothing. `tokenHash` moves from `common/auth/mcp/mcp-verifier.ts` to
   `common/infra/crypto/token-hash/` **(new)** and both use it. Rights `contacts:read`,
   `messages:read`, `messages:send`; an end date (required, ≤ 365 days); `last_used_at` written only
   when older than a minute; revoke, never delete. Shown once; never in a log or an audit row.
8. **Public routes** `/v1/contacts`, `/v1/conversations`, `/v1/messages`: `@Public()`
   (`common/auth/decorators.ts:20`, since `AuthGuard` is global, `auth.module.ts:71`), then in this
   order `@CrmSection('api')` (404 while off, no lookup; Nest applies decorators bottom-up, so one
   `UseGuards(CrmSectionGuard, IpLimitGuard, ApiKeyGuard, KeyLimitGuard)` names the order and a test
   proves the key repo is never called while off), a per-IP limit of 300 a minute, the
   `ApiKeyGuard` **(new)** (401 `invalid_key` for unknown, revoked or past its end alike), the right
   (403 `missing_right`), 60 a minute per key (429). Both buckets fail closed (503
   `try_later`) where `RateLimitRepo` fails open today (`common/http/rate-limit.repo.ts:39-42`): a
   `failClosed` option. A staff token on `/v1` and a key on a staff route are both 401.
9. **Never out through a key:** the people of the campaigns plan rule 4 «never» list (teachers by
   contact or by phone, staff, job applicants, the academy's numbers); per address, a student's own
   number; per message, the `notifications` line (lesson reminders, reports, codes),
   rows with `lesson_id`, rows `sent_by_teacher_id`, hidden or deleted rows, internal notes, and
   template parameters (a template row shows its key only). Reason: a key has no role.
10. **Sending** (`POST /v1/messages`) goes only through `queueChatMessage` **(base)** with `origin:
    { kind: 'api', id: <key id> }`, `lane: 'slow'`, the academy's chat number as `sender`, `dedupKey
    'api:<key id>:<Idempotency-Key>:<first 16 hex of the body hash>'`. Its refusals are 409 with the
    same words. Free text only within 24 hours.
11. **Idempotency-Key** (required on POST, 8–100 visible characters), 48 hours in
    `crm_api_requests`: the body hash is SHA-256 of the parsed body as canonical JSON (keys sorted);
    the same key and body answers the stored answer; another body 422 `idempotency_mismatch`; a
    `running` row younger than 2 minutes 409 `idempotency_running`, older is taken over.

### Event delivery

12. **Addresses** (`crm_webhooks`, at most 10): `https`, port 443, no user, password or query
    string; the secret is made by the server (`extensions.gen_random_bytes`), shown once, kept in
    Vault as `crm_webhook:<id>:secret`; never in a table, log or audit row.
13. **What goes:** the kinds the address chose of `contact.updated`, `contact.tag_added`,
    `contact.tag_removed`, `contact.merged`, `conversation.assigned`, `conversation.status_changed`,
    `message.received` **(auto)**, `lead.status_changed` **(p5)**, `deal.stage_changed` **(p5)**;
    never for a «never» person of the campaigns rule 4 (the listener resolves `contact_id`,
    `conversation_id`, `lead_id` or `deal_id` to the contact first, and first asks whether the
    switch is on and any enabled address chose the kind, so `message.received` costs nothing
    otherwise). Body `{ id, kind, occurred_at, data }`, `data`
    the event's payload: ids and its own enum words (a status, `from`, `to`), no text. Headers
    `X-AB-Event`, `X-AB-Delivery`, `X-AB-Signature: t=<unix>,v1=<hex HMAC-SHA256 of "<t>.<body>">`
    (`hmacSha256Hex`, `common/infra/crypto/hmac/hmac.ts`). `contact.tag_added` and
    `conversation.assigned` arrive only once the automations plan's Task 2 repairs their ids.
14. **Tries** at 1, 5, 30 minutes, 2 and 12 hours after the first failure, then `given_up`; 2xx
    done; 410 gives up at once. `failing_since` is set at a failure after a success and cleared by a
    2xx; after 3 days the address is switched off and the admins with `api.manage` get one push
    (`webhook_off` **(new kind)**). `last_error` holds the status and a fixed word, never the
    answer's text.
15. **Isolation:** its own job; one delivery in flight per address; each delivery, redirects
    included, has a 10 s total deadline and reads at most 64 KB of the answer; a pass starts the
    posts side by side and ends within that deadline, so a hung address delays no other and never
    the sender. The test button queues a `webhook.test` delivery for that one address
    (`crm_webhook_enqueue_one(p_webhook, p_kind, p_data)`); nothing posts inside an API request.
16. **The address check** (`common/infra/net/outbound-address.ts` **(new)**: `common/infra/http`
    holds 12 code files). Refused: loopback, 0/8, 10/8, 100.64/10, 169.254/16, 172.16/12,
    192.0.0/24, 192.168/16, 198.18/15, 224/4, 240/4, 255.255.255.255, ::/128, ::1, ::/96,
    ::ffff:0:0/96 of any refused IPv4, 64:ff9b::/96, 2001::/32, 2002::/16, fc00::/7, fe80::/10,
    fec0::/10, ff00::/8, and the platform's own addresses (its public API and web hosts from env,
    resolved, and `os.networkInterfaces()`). A literal IP (after `new URL`, which turns `2130706433`
    or `0x7f.1` into `127.0.0.1`) is checked as it is; a name is checked at save time through a
    resolver port, and again in the connection's `lookup` (`{ all: true }`: every address must
    pass), so the address checked is the one connected to. Only 307 and 308 are followed, at most 3,
    each new `Location` checked again and signed again; other 3xx are failures.

## Data (migrations: the first free numbers after develop's newest)

File rules as in the campaigns plan.

- `…_first_replies.sql` **(new)**: `crm_first_replies (conversation_id uuid, asked_at timestamptz,
  day date, channel conversation_channel, answered_at, answered_by uuid, work_seconds int, primary
  key (conversation_id, asked_at))`, indexes `(day)`, `(answered_by, day)`; `crm_dashboard_days (day
  date primary key, new_chats jsonb not null, closed_at timestamptz)`; `crm_work_seconds(p_from,
  p_to, p_zone text, p_days int[], p_start int, p_end int) returns int`;
  `crm_first_reply_rows(p_from, p_to, p_hours jsonb)`; `crm_first_replies_close(p_day date, p_hours
  jsonb)` (upsert that only fills a null `answered_at`; marks the day); `crm_dashboard(p_viewer,
  p_from, p_to, p_channel, p_person, p_hours)` (one call, rule 1 checked inside). `p_hours` is `{
  zone, days, start, end }`, parsed by zod before the call. Waits read `messages_conversation_idx
  (conversation_id, created_at desc)` (`mig/20261222000100_crm_conversations.sql:106`); EXPLAIN
  proves it; no new index on `messages`.
- `…_api_keys.sql` **(new)**: `crm_api_keys (id uuid pk, name text 1–60, prefix text unique check
  '^[a-z0-9]{8}$', hash text unique check '^[0-9a-f]{64}$', rights text[] not null check (rights <@
  array['contacts:read','messages:read','messages:send'] and cardinality(rights) > 0), expires_at
  not null, last_used_at, revoked_at, created_by → profiles on delete set null, created_at)`;
  `crm_api_requests (key_id → crm_api_keys on delete cascade, idem_key text, body_hash text, state
  text check in ('running','done'), status int, answer jsonb, created_at, primary key (key_id,
  idem_key))`, index `(created_at)`; `crm_api_key_find(p_hash text)` (the live key or nothing).
- `…_webhooks.sql` **(new)**: `crm_webhooks (id uuid pk, name text 1–60, url text, kinds text[] not
  null, enabled boolean not null default true, failing_since, created_by, created_at, updated_at,
  version int)`; `crm_webhook_deliveries (id uuid pk, webhook_id → crm_webhooks on delete cascade,
  event_id uuid, kind text, data jsonb, state text check in ('waiting','sending','done','given_up'),
  tries int not null default 0 (posts made), next_at, lease_until, last_status int, last_error text
  check length ≤ 60, created_at, unique (webhook_id, event_id))`, indexes `(next_at) where state =
  'waiting'`, `(webhook_id, state)`. Functions: `crm_webhook_secret_set(p_id)` (makes, stores and
  returns the secret once), `crm_webhook_secret_read(p_ids uuid[])`, `crm_webhook_delete(p_id)`
  (the Vault entry first, then the row), `crm_webhook_enqueue(p_event_id, p_kind, p_data)`,
  `crm_webhook_claim(p_limit, p_now)` (`for update skip locked`, one `sending` per address, lease
  1 minute), `crm_webhook_finish(p_id, p_status, p_word, p_now)` (rule 14's table).
- `…_webhook_push_kind.sql`: `webhook_off`, alone; also in
  `packages/catalog/src/enums/messaging.ts`, the notification catalogue, `kind-permissions.ts`, the
  web paths and the phone's route map.
- All tables RLS on, no policy, revoke from `anon, authenticated`. Rollback: `crm_webhook_delete`
  for every row, then drop functions and tables.

## Contracts (`shared/messaging/chat/crm/dashboard/`, `shared/messaging/chat/crm/api-access/` (new))

- `crmDashboardQuerySchema` (strict), `crmDashboardSchema` (grows), `workHoursSchema`.
- `API_KEY_RIGHTS`, `WEBHOOK_KINDS`, `DELIVERY_STATES`: named `z.enum`s; `crmApiAccessRoutes`,
  `crmDashboardRoutes`, `v1Routes`.
- `v1ContactSchema { id, name, addresses: { channel, external_id }[], tag_ids }`,
  `v1ConversationSchema { id, channel, contact_id, status, last_message_at }` (from
  `thread_summaries` by phone; channel chats come with the channels plan), `v1MessageSchema { id,
  conversation_id, direction, kind: 'text' | 'template' | 'media', text?, template_key?, status,
  created_at }` (`kind` derived from `body`, `template_key`, `media_mime`); pages of at most 100
  with an opaque cursor (base64url of the keyset `(created_at, id)`); `v1SendSchema` (strict).

## Routes

| Route                                                                      | Right                              | Answer and errors                      |
| -------------------------------------------------------------------------- | ---------------------------------- | -------------------------------------- |
| `GET /crm/dashboard`                                                       | `crm.dashboard`                    | figures; 404 off                       |
| `GET`, `PUT /crm/dashboard/work-hours`                                     | `settings.read` / `settings.write` | not section-gated; 400 start ≥ end     |
| `GET /crm/api-keys`, `POST`, `POST /crm/api-keys/:id/revoke`               | `api.manage`                       | the key once; 404 off                  |
| `GET /crm/webhooks`, `POST`, `PATCH /:id`, `DELETE /:id`, `POST /:id/test` | `api.manage`                       | the secret once; 400 `address_refused` |
| `GET /crm/webhooks/:id/deliveries?state=&cursor=`                          | `api.manage`                       | 25 a page                              |
| `GET /v1/contacts`, `/v1/contacts/:id`                                     | key `contacts:read`                | 401, 403, 404, 429, 503                |
| `GET /v1/conversations`, `/v1/conversations/:id/messages`                  | key `messages:read`                | same                                   |
| `POST /v1/messages`                                                        | key `messages:send`                | 202 `{ id, already }`; 409; 422        |

Staff writes are audited (`crm_api_key_created`, `…_revoked`, `crm_webhook_created`, `…_changed`,
`…_deleted`) with ids and names only.

## Jobs and events

- `CrmFirstRepliesJob` **(new)** (`crm-first-replies`), every 10 minutes, `// poll: an academy day
  ends at a time`: closes the days after the newest `crm_dashboard_days` row up to yesterday (at
  most 30), then refreshes unanswered waits of the last 7 days. Off: nothing; it catches up when on.
- `CrmWebhooksJob` **(new)** (`crm-webhooks`, kicked by the listener), every 30 s, `// poll: a try
  is due at a time`: claim 20, post side by side through the port, finish each.
- `WebhookEventsListener` **(new)**: per kind of rule 13, one `crm_webhook_enqueue`, then a kick.
- `CrmApiRequestsJob` **(new)** daily, `// poll: 48 hours pass`: deletes old requests, 500 a batch.
- Ports: `webhook-post.port.ts` with `webhook-post.https.adapter.ts` (the only `node:https` import,
  its `lookup` doing rule 16) and `dns-resolve.port.ts` with `dns-resolve.node.adapter.ts`, each
  with its registry, in `C/api-access/delivery/`.
- Event `api_access.updated { webhook_id }` **(new)**, at most once per pass per address whose
  state changed; the deliveries table refreshes on it and on focus.

## Screens

- **Web** `web/features/crm/dashboard/` (new; `features/crm/` from the campaigns plan, or here
  first): `CrmDashboardPage/` (title «لوحة التواصل»; one control row: range `SegmentedControl`,
  channel and person `Select`; four figure cards; three `ChartFigure`s with «عرض كجدول»), route
  `web/routes/admin/(crm)/crm-dashboard.tsx`. `web/features/crm/api-access/` (new): `ApiAccessPage/`
  with tabs «مفاتيح الربط» and «إرسال الأحداث», `KeyDialog/` (name, rights, end date; then the key
  once with a copy button), `WebhookDialog/`, `DeliveriesTable/`; route
  `web/routes/admin/(crm)/api-access.tsx`. Work hours in the sections page's dashboard row.
- **Phone** `phone/inbox/leads/dashboard/` (new): figure cards (`Section`), range `FilterPills`
  (`packages/mobile-kit/src/ui/form`), pull to refresh; row
  `phone/more/sections/CrmDashboardMoreRow/`; route
  `apps/staff-mobile/app/(tabs)/more/crm-dashboard.tsx`.
- States: off (no request), no right, loading, error with retry, empty («لا محادثات في هذه الفترة»),
  offline (last figures with «آخر تحديث»), a key or secret shown once.

## Words

«لوحة التواصل» · «محادثات مفتوحة» · «تنتظر ردًا منّا» · «غير مسندة» · «أقدمها منذ {time}» · «متوسط
أول رد» · «في ساعات الدوام» · «بلا رد» · «محادثات جديدة يوميًا» · «أول رد لكل موظف» · «أين يقف
العملاء» · «عرض كجدول» · «مفاتيح الربط» · «مفتاح جديد» · «انسخ المفتاح الآن؛ لن يظهر مرة أخرى» ·
«ينتهي في» · «إيقاف المفتاح» · «إرسال الأحداث» · «عنوان جديد» · «العنوان غير مسموح: يشير إلى شبكة
داخلية» · «أُوقف العنوان بعد فشل متكرر» · «في الانتظار / يُرسل / وصل / توقفت المحاولات». Changed:
`crmSections.rows.api.name` «واجهة API وإشعارات الأنظمة الأخرى» → «مفاتيح الربط وإرسال الأحداث».

## Tasks (in order; each test first)

1. **Plan** (this file). Done.
2. **Pure parts.** `ADMIN_BASE_ONLY` in `packages/catalog/src/permissions/catalog.ts` (its test:
   a sales-based role with `api.manage` holds nothing), `common/infra/crypto/token-hash/`,
   `common/infra/net/outbound-address.ts`, `C/api-access/delivery/signature.ts` (new), with tests:
   every range both ways, literal forms, a name resolving to one public and one private address, a
   known signature. Stryker. Needs: nothing.
3. **Shared and settings.** Contracts, the three settings and their group, both event kinds (shared
   catalogue and the api's `event-handlers.ts`), the push kind's places, builders `anApiKey()`,
   `aWebhook()`, i18n. Needs: nothing.
4. **DB.** The migrations, `packages/db/src/types.ts`, SQL specs
   `e2e/tests/messaging/crm-{dashboard,api-keys,webhooks}*.sql.spec.ts` (new, `developOnly`).
   Failing first: work seconds over a weekend, a clock change and a wait after hours; a wait open
   over a close is filled later once; two claims never take two deliveries of one address; the
   tries; revoked and expired keys found as nothing. Needs: 3; `origin_kind` from `lane/crm-base`'s
   migrations for rule 3.
5. **API, dashboard.** `C/dashboard/` (new) and `crm-first-replies`. Needs: 4.
6. **API, keys and v1.** `C/api-access/{keys,public,requests,access}/` (new). `POST /v1/messages`
   needs the foundation's `queueChatMessage`. Failing first: «Tests, http». Needs: 2–4.
7. **API, webhooks.** `C/api-access/{webhooks,deliveries,delivery,listener,job}/` (new). Needs:
   2–4; the automations plan's Task 2 and 3 for `message.received` and the repaired ids.
8. **Client core, web, phone.** `cc/messaging/templates/crm/{dashboard,api-access}/` (new) and the
   screens. Design review. Needs: 5–7.
9. **Ship.** Browser specs (figures on a seeded day, a key made and revoked, a delivery to a local
   receiver retried), areas, pictures; docs/77 §4 names these tables (`crm_api_keys`,
   `crm_webhooks`, `crm_webhook_deliveries`, not `api_keys`, `webhook_endpoints`,
   `webhook_deliveries`).

## Tests

- **Unit, property, mutation:** the address check (property: no generated refused address passes),
  the signature, the tries, work seconds against a TS reference (property), idempotency, the key
  regex. Stryker on all.
- **SQL, two connections:** two webhook workers, one address → one in flight; a killed worker's
  lease taken again; two POSTs with one Idempotency-Key → one message.
- **http per role and key:** 404 off on every route; staff roles (admin, admin-based custom,
  sales-based custom with `api.manage`, sales, teacher, assistant); `/v1` with no key, a bad,
  revoked or expired key, a missing right, the 61st request, a staff token, a key on a staff route;
  no teacher contact, student number, note, notifications-line row or template value in any answer.
- **Delivery:** a receiver that hangs or trickles delays no other address and no sender pass; a
  redirect to a private address and a name that changes its answer after saving are refused.

## With the switch off

`crm_dashboard_enabled` off: 404, no day closed. `crm_api_enabled` off: every `/v1` route 404 before
any lookup, the listener writes nothing, the delivery job returns; keys and addresses stay. The
work-hours settings and `ADMIN_BASE_ONLY` act whatever the switches say.

## What can start when

Today: Tasks 1, 2, 3, and 4–5 for the dashboard (rule 3's `origin_kind` filter once the
foundation's migrations are on develop). After `lane/crm-base`'s TypeScript part: `POST
/v1/messages`. After phase 5: the stage and deal kinds of event delivery. After the automations
plan's Tasks 2–3: `message.received` and the repaired kinds.

## Folder counts

`C/dashboard/` 3 folders (`figures/`, `work-hours/`, `job/`); `C/api-access/` 9 folders, `tests/`,
`index.ts`; `common/infra/` 9 folders (+`net/`); `common/infra/crypto/` 3 (+`token-hash/`);
`web/features/crm/` +2; `web/routes/admin/(crm)/` +2 files; `phone/inbox/leads/` +1;
`phone/more/sections/` +1.

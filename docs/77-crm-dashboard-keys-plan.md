# 77 · The CRM inside the platform: build plan (phase 9, dashboard, access keys, event delivery)

> Executors: build task by task, test first (rule 14). Read docs/77 §4, §5, §8, §11, the boards
> `docs/design/crm/Dashboard.dc.html` (layout only) and the campaigns plan (who never gets a
> message). Code references: `api/`, `C/` = `api/messaging/numbers/crm/`, `web/`, `phone/`,
> `mig/`, `shared/`, `cc/`, `common/` = `apps/api/src/common/`. **(new)** = this plan creates it;
> **(base)** = `lane/crm-base`; **(p5)** = phase 5; **(auto)** = the automations plan.

**Goal:** three parts, each behind its switch: «لوحة التواصل» (`crm_dashboard_enabled`) shows how
fast the team answers and where people stand; «مفاتيح الربط» and «إرسال الأحداث»
(`crm_api_enabled`) let another system read contacts and chats, send through the platform, and
hear of events, without ever touching a lesson message.

## Left out

- «اشتراكات بدأت من محادثة» on the board: no record ties a subscription to a chat; later.
- Charts on the phone, export of the dashboard, a custom date range beyond 7 and 30 days.
- Keys on the phone (a secret shown once belongs on a desk), OAuth, per-key IP lists.
- Event delivery of message bodies, names or numbers: ids only.
- Writing contacts, tags or stages through the API: read and send only.

## Decided rules, with the reason

### Dashboard

1. **Figures** (`GET /crm/dashboard?range=7|30&channel=&person=`, `crm.dashboard`, admin base,
   `@CrmSection('dashboard')`): open chats (`conversations.status in ('open','pending')`) and how
   many wait for us; unassigned open chats and the oldest wait; the first answer time; new chats a
   day by channel; first answer per person; contacts per stage (the `stage` strings of
   `crm_contacts_page`, `mig/20261229000150_contact_page.sql:172`). Every answer carries
   `server_now`.
2. **First answer** = for each inbound message that starts a wait (no unanswered inbound before it
   in that chat), the time to the next outbound row written by a person (`created_by` not null,
   `origin_kind` null or `'answer'` **(base)**), counted in working minutes only. Working hours are
   new settings: `crm_work_days` (`int_list`, weekdays 0–6, default all seven; the owner may narrow it), `crm_work_start_hour`
   and `crm_work_end_hour` (`int`, defaults 9 and 21), in `academy_timezone`, owned group
   `crm_dashboard` **(new)** (the `crm` group is at its limit of 8 keys,
   `packages/settings/src/value-groups/tests/value-groups.test.ts`). The person is the writer of
   that first answer. Reason: the board's «لا يُحسب الوقت خارج الدوام».
3. **One SQL rule, two stores.** `crm_first_reply_rows(p_from, p_to, p_hours jsonb)` **(new)** gives
   the waits of a period; a nightly job writes finished academy days into `crm_first_replies`
   **(new)**; today is counted live by the same function. Reason: past days never change, and today
   must be live.
4. **Charts.** At most 3 on the web: new chats a day (`ColumnChart`), first answer per person
   (`BarList`), contacts per stage (`BarList`), each with «عرض كجدول». The phone shows the
   figures as cards, no chart. Teachers see nothing; sales see nothing unless their role gets
   `crm.dashboard` (admin base only).

### Access keys

5. **The key** `crm_api_keys` **(new)**: `ab_key_<prefix 8>_<secret 43, base64url>`, shown once;
   stored `prefix` (unique) and `hash` = SHA-256 hex, the same `tokenHash` as the admin credential
   (`common/auth/mcp/mcp-verifier.ts`). Rights: `contacts:read`, `messages:read`, `messages:send`
   (a named `z.enum`); an end date (required, at most 365 days); last use (written at most once a
   minute); revoke (`revoked_at`, never deleted). Managed with `api.manage`, admin base.
6. **The public routes** `/v1/contacts`, `/v1/conversations`, `/v1/messages`: their own guard
   `ApiKeyGuard` **(new)**, never the staff `AuthGuard`, so a key can never reach a staff route;
   404 while `crm_api_enabled` is off; 401 `invalid_key` (unknown, revoked or past its end, one
   answer for all three); 403 `missing_right`; 60 a minute per key through `RateLimitRepo`
   (`common/http/rate-limit.repo.ts`, bucket `api-key:<id>`), 429 `too_many_requests`.
7. **Never out through a key:** teacher contacts (`contacts.teacher_id`), staff and the academy's
   own numbers, a student's own number (`guardian_phones.student_id` set), internal notes, money.
   Reason: a key has no role; the same privacy rules as the campaigns plan rule 4.
8. **Sending** (`POST /v1/messages`, `messages:send`) goes only through `queueChatMessage`
   **(base)** with `origin: { kind: 'api', id: <key id> }`, `lane: 'slow'`, `dedupKey
   'api:<key id>:<Idempotency-Key>'`. Its refusals become 409 with the same words: `window_closed`,
   `opted_out`, `no_number`, `number_not_direct`, `template_not_ready`. Free text only within 24
   hours, else an approved template. Reason: one sender, lessons first.
9. **Idempotency-Key** (required on POST, 8–100 visible characters): kept 48 hours in
   `crm_api_requests` **(new)** with the body's SHA-256; the same key and body answers the stored
   answer; another body 422 `idempotency_mismatch`; one still running 409 `idempotency_running`.

### Event delivery

10. **Addresses** `crm_webhooks` **(new)**: `https` only, port 443, no user or password in the URL,
    at most 10 addresses; the secret is made by the server, shown once, kept in Vault
    (`crm_webhook:<id>:secret`, written like `wa_meta_app_secret_set`,
    `mig/20261217000100_wa_meta_apps.sql:62`), never in a table or a log.
11. **What is sent:** the kinds the address chose from `contact.updated`, `contact.tag_added`,
    `contact.tag_removed`, `contact.merged`, `conversation.assigned`,
    `conversation.status_changed`, `message.received` **(auto)**, `lead.status_changed` **(p5)**,
    `deal.stage_changed` **(p5)**. Body: `{ id, kind, occurred_at, data }`, `data` the event's ids
    only. Headers `X-AB-Event`, `X-AB-Delivery`, `X-AB-Signature: t=<unix seconds>,v1=<hex
    HMAC-SHA256 of "<t>.<body>">` (`hmacSha256Hex`, `common/infra/crypto/hmac/hmac.ts`).
12. **Tries** after 1, 5 and 30 minutes, 2 and 12 hours, then `given_up`; a 2xx is done; 410 gives
    up at once; others try again. A delivery has a unique `(webhook_id, event_id)`.
13. **One slow address never delays another or a lesson:** its own job in the worker, never the
    sender; one delivery in flight per address; 5 s timeout; at most 20 deliveries a pass; an
    address failing for 3 days is switched off with one bell (`webhook_off` **(new push kind)**).
14. **The address check** (`outbound-address.ts` **(new)**, pure): refused when any resolved address
    is loopback, private (10/8, 172.16/12, 192.168/16), link-local (169.254/16, fe80::/10),
    carrier-grade (100.64/10), unique-local (fc00::/7), unspecified, multicast, an IPv4-mapped IPv6
    of any of these, or one of the server's own. It runs when the address is saved, and again inside
    the connection's `lookup`, after the name is resolved, so the checked address is the one
    connected to; redirects are never followed by the client: each `Location` is checked again
    and followed at most 3 times. Reason: no request may reach the server's own network.

## Data (migrations `20270104000100`–`199`, or the first free day after the automations plan)

Same file rules as the campaigns plan.

- `…100_first_replies.sql` **(new)**: `crm_first_replies (conversation_id uuid, asked_at timestamptz,
  day date, channel conversation_channel, answered_at timestamptz, answered_by uuid, work_seconds
  int, primary key (conversation_id, asked_at))`, indexes `(day)`, `(answered_by, day)`;
  `crm_work_seconds(p_from, p_to, p_zone text, p_days int[], p_start int, p_end int) returns int`;
  `crm_first_reply_rows(p_from, p_to, p_hours jsonb)`; `crm_first_replies_close(p_day date,
  p_hours jsonb)` (insert `on conflict do nothing`, safe twice); `crm_dashboard(p_viewer, p_from,
  p_to, p_channel, p_person, p_hours)` (all figures in one call, `crm_inbox_holds(role,
  'crm.dashboard')` checked inside). Index for the waits: `messages (conversation_id, created_at)
  where conversation_id is not null` exists (`messages_conversation_idx`,
  `mig/20261222000100_crm_conversations.sql:106`); EXPLAIN proves it is used.
- `…110_api_keys.sql` **(new)**: `crm_api_keys (id uuid pk, name text 1–60, prefix text unique check
  '^[a-z0-9]{8}$', hash text unique check '^[0-9a-f]{64}$', rights text[] not null check (rights <@
  array['contacts:read','messages:read','messages:send'] and cardinality(rights) > 0), expires_at
  timestamptz not null, last_used_at, revoked_at, created_by → profiles on delete set null,
  created_at)`; `crm_api_requests (key_id → crm_api_keys on delete cascade, idem_key text, body_hash
  text, state text check in ('running','done'), status int, answer jsonb, created_at, primary key
  (key_id, idem_key))`, index `(created_at)`. `crm_api_key_find(p_prefix, p_hash)` returns the live
  key or nothing.
- `…120_webhooks.sql` **(new)**: `crm_webhooks (id uuid pk, name text 1–60, url text, kinds text[]
  not null, enabled boolean not null default true, failing_since timestamptz, created_by,
  created_at, updated_at, version int)`; `crm_webhook_deliveries (id uuid pk, webhook_id →
  crm_webhooks on delete cascade, event_id uuid, kind text, data jsonb, state text check in
  ('waiting','sending','done','given_up'), tries int not null default 0, next_at timestamptz,
  lease_until, last_status int, last_error text check length ≤ 300, created_at, unique (webhook_id,
  event_id))`, indexes `(next_at) where state = 'waiting'`, `(webhook_id, state)`; Vault functions
  `crm_webhook_secret_set(p_id)` (makes and stores a random secret, returns it once) and
  `crm_webhook_secret_read(p_ids uuid[])`; `crm_webhook_enqueue(p_event_id, p_kind, p_data)`
  (one row per enabled address that chose the kind, `on conflict do nothing`);
  `crm_webhook_claim(p_limit, p_now)` (`for update skip locked`, at most one `sending` per
  address, lease 1 minute); `crm_webhook_finish(p_id, p_status, p_error, p_now)` (done, next try or
  given up, by the fixed table of rule 12).
- `…130_dashboard_push_kind.sql`: `webhook_off` push kind, alone.
- All tables: RLS on, no policy, revoke from `anon, authenticated`, `service_role` RPCs only.
  Rollback: drop functions, then tables; Vault entries removed by `crm_webhook_delete`.

## Contracts (`shared/messaging/chat/crm/dashboard/` and `shared/messaging/chat/crm/api-access/` (new))

- `crmDashboardQuerySchema` (strict), `crmDashboardSchema` (grows): figures, `days[]`, `people[]`,
  `stages[]`, `server_now`.
- `API_KEY_RIGHTS`, `WEBHOOK_KINDS`, `DELIVERY_STATES`: named `z.enum`s.
- Public `v1` shapes: `v1ContactSchema { id, name, addresses: { channel, external_id }[], tags }`,
  `v1ConversationSchema { id, channel, contact_id, status, last_message_at }`, `v1MessageSchema {
  id, conversation_id, direction, kind, text?, template_key?, status, created_at }`, cursor pages of
  at most 100; `v1SendSchema` (strict) `{ contact_id, text } | { contact_id, template_key, params }`.
- `crmWebhookCreateSchema` (strict) and the event body schema `webhookBodySchema`.

## Routes

| Route                                                                      | Right                              | Answer and errors                                       |
| -------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------- |
| `GET /crm/dashboard`                                                       | `crm.dashboard`                    | figures; 404 off                                        |
| `GET /crm/dashboard/work-hours`, `PUT …`                                   | `settings.read` / `settings.write` | the three settings; not section-gated                   |
| `GET /crm/api-keys`, `POST`, `POST /crm/api-keys/:id/revoke`               | `api.manage`                       | the POST answers the key once; 404 off                  |
| `GET /crm/webhooks`, `POST`, `PATCH /:id`, `DELETE /:id`, `POST /:id/test` | `api.manage`                       | the POST answers the secret once; 400 `address_refused` |
| `GET /crm/webhooks/:id/deliveries?state=&cursor=`                          | `api.manage`                       | 25 a page                                               |
| `GET /v1/contacts`, `GET /v1/contacts/:id`                                 | key `contacts:read`                | 401, 403, 404, 429                                      |
| `GET /v1/conversations`, `GET /v1/conversations/:id/messages`              | key `messages:read`                | same                                                    |
| `POST /v1/messages`                                                        | key `messages:send`                | 202 `{ id, already }`; 409 refusals; 422                |

Staff routes: `@CrmSection('dashboard')` or `@CrmSection('api')`, admin base; every write audited
(`crm_api_key_created`, `…_revoked`, `crm_webhook_created`, `…_changed`, `…_deleted`).

## Jobs and events

- `CrmFirstRepliesJob` **(new)** (`crm-first-replies`), a `TickerJob` every 10 minutes, `// poll:
  an academy day ends at a time`: closes every finished academy day not yet closed (at most 30 back).
- `CrmWebhooksJob` **(new)** (`crm-webhooks`, kicked by the listener), a `TickerJob` every 30 s,
  `// poll: a try is due at a time`: claim, post through the port, finish. The posts of one pass run
  side by side across addresses; one address never waits for another.
- `WebhookEventsListener` **(new)**: for each kind of rule 11, one `crm_webhook_enqueue` call, then
  a kick. Safe twice (unique per address and event).
- `CrmApiRequestsJob` **(new)** daily, `// poll: 48 hours pass`: deletes requests older than 48
  hours in batches of 500.
- Port `webhook-post.port.ts` **(new)** with `webhook-post.https.adapter.ts` (only file that imports
  `node:https`, using its `lookup` option for rule 14) and `webhook-post.registry.ts`.

## Screens

- **Web** `web/features/crm/dashboard/` (new): `CrmDashboardPage/` (title «لوحة التواصل», one
  control row: range `SegmentedControl`, channel and person `Select`; four figure cards; three
  `ChartFigure`s with «عرض كجدول» switching to a table), route
  `web/routes/admin/(crm)/crm-dashboard.tsx`. `web/features/crm/api-access/` (new):
  `ApiAccessPage/` with tabs «مفاتيح الربط» and «إرسال الأحداث», `KeyDialog/` (name, rights,
  end date; then the key once with a copy button and «لن يظهر مرة أخرى»), `WebhookDialog/`,
  `DeliveriesTable/`; route `web/routes/admin/(crm)/api-access.tsx`. Work hours on the sections
  page's dashboard row («إعداد خاص»).
- **Phone** `phone/inbox/leads/dashboard/` (new): the figures as cards (`Section`), range chips,
  pull to refresh; row `phone/more/sections/CrmDashboardMoreRow/`; route
  `apps/staff-mobile/app/(tabs)/more/crm-dashboard.tsx`.
- States: off (no request), no right, loading skeleton, error with retry, empty («لا محادثات في
  هذه الفترة»), offline (the last figures with «آخر تحديث»), a key or secret shown once.

## Words

«لوحة التواصل» · «محادثات مفتوحة» · «تنتظر ردًا منّا» · «غير مسندة» · «أقدمها منذ {time}» · «متوسط
أول رد» · «في ساعات الدوام» · «محادثات جديدة يوميًا» · «أول رد لكل موظف» · «أين يقف العملاء» · «عرض
كجدول» · «مفاتيح الربط» · «مفتاح جديد» · «انسخ المفتاح الآن؛ لن يظهر مرة أخرى» · «ينتهي في» · «إيقاف
المفتاح» · «إرسال الأحداث» · «عنوان جديد» · «العنوان غير مسموح: يشير إلى شبكة داخلية» · «أُوقف العنوان
بعد فشل متكرر» · states «في الانتظار / يُرسل / وصل / توقفت المحاولات». Changed text:
`crmSections.rows.api.name` «واجهة API وإشعارات الأنظمة الأخرى» → «مفاتيح الربط وإرسال الأحداث».

## Tasks (in order; each test first)

1. **Plan** (this file). Done.
2. **Address check and signing (pure).** `common/infra/http/outbound-address.ts` (new) and
   `C/api-access/webhooks/signature.ts` (new) with tests: every range of rule 14 both ways,
   IPv4-mapped IPv6, a name resolving to one public and one private address (refused), the signature
   of a known body. Stryker. Needs: nothing.
3. **DB.** `mig/…100`–`…130`, `packages/db/src/types.ts`, SQL specs
   `e2e/tests/messaging/crm-{dashboard,api-keys,webhooks}*.sql.spec.ts` (new, `developOnly`).
   Failing first: work seconds across a weekend, a clock change and a wait that starts after hours;
   the close is safe twice; two claims never take two deliveries of one address; the try table;
   revoked and expired keys found as nothing. Needs: nothing for the dashboard and keys;
   `lane/crm-base` for `origin_kind` in rule 2 (before it, count `created_by` only).
4. **Shared and settings.** The contracts, the three settings and their group, builders
   `anApiKey()`, `aWebhook()`, i18n. Needs: nothing.
5. **API, dashboard.** `C/dashboard/` (new), the two jobs' first: `crm-first-replies`. Needs: 3, 4.
6. **API, keys and v1.** `C/api-access/{keys,public,requests,access}/` (new). `POST /v1/messages`
   needs `lane/crm-base`. Failing first: «Tests, http». Needs: 3, 4.
7. **API, webhooks.** `C/api-access/{webhooks,deliveries,listener,job}/` (new), the adapter. Needs:
   2–4; `message.received` from the automations plan Task 3 for that kind.
8. **Client core, web, phone.** `cc/messaging/templates/crm/{dashboard,api-access}/` (new) and the
   screens. Design review. Needs: 5–7.
9. **Ship.** Browser specs (dashboard figures with a seeded day, a key made and revoked, a webhook
   delivered to a local receiver and retried), areas, pictures.

## Tests

- **Unit, property, mutation:** `outbound-address.ts` (property: no generated private address
  passes), the signature, the try table, work seconds against a TS reference (property), the
  idempotency rules. Stryker on all four.
- **SQL, two connections:** two webhook workers, one address → one delivery in flight; a killed
  worker's lease is taken again; two POSTs with one Idempotency-Key → one message.
- **http per role and key:** 404 off for every route; staff roles for staff routes (admin,
  admin-based custom, sales, teacher, assistant); for `/v1`: no key, a bad key, a revoked key, a
  key past its end, a key without the right, the 61st request in a minute, a staff token on `/v1`
  and a key on a staff route (both 401); no teacher contact, student number or note in any answer.
- **Delivery:** a receiver that hangs 30 s delays no other address and no sender pass; a redirect to
  a private address is refused; a name that changes its answer between save and send is refused.

## With the switch off

`crm_dashboard_enabled` off: the dashboard route 404 and its job closes no day (it catches up when
on). `crm_api_enabled` off: every `/v1` route 404 (a key is not even looked up), the listener writes
no delivery, the delivery job returns, keys and addresses stay. The work-hours settings act anyway.

## What can start when

- **Today:** Tasks 1, 2, 4, and 3 and 5 for the dashboard (counting `created_by` only).
- **After `lane/crm-base`:** the `origin_kind` filter of rule 2 and `POST /v1/messages`.
- **After phase 5:** the stage figure keeps the contacts' `stage` strings; the `lead.status_changed`
  and `deal.stage_changed` kinds of event delivery.
- **After the automations plan Task 3:** the `message.received` kind.

## Folder counts

`C/` gains `dashboard/` and `api-access/`; `C/api-access/` 9 folders + 1 file; `web/features/crm/`
+2; `web/routes/admin/(crm)/` +2 files; `phone/inbox/leads/` +1; `phone/more/sections/` +1.

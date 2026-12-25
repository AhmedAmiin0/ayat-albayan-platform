# 77 · The CRM inside the platform: build plan (phase 6, campaigns)

> Executors: build task by task, test first (rule 14). Read docs/77 §4, §5, §7, §8, §11, the
> foundation lane `lane/crm-base` (message stops, the slow lane, `queueChatMessage`, `beforeSend`),
> `docs/77-crm-contacts-plan.md` and the boards `docs/design/crm/Broadcast*.dc.html` (layout only:
> every «بث» on them reads «حملة»). Reading notes on an older develop: `docs/crm-broadcasts-notes/`
> (the code wins). Code references: `api/` = `apps/api/src/modules/`, `C/` =
> `api/messaging/numbers/crm/`, `S/` = `api/messaging/whatsapp/sender/`, `web/` =
> `apps/staff-web/src/`, `phone/` = `apps/staff-mobile/src/`, `mig/` =
> `packages/db/supabase/migrations/`, `shared/` = `packages/shared/src/`, `cc/` =
> `packages/client-core/src/`. **(new)** marks a name this plan creates; **(base)** a name
> `lane/crm-base` creates; every other name exists on develop `c0c0dd67`.

**Goal:** «الحملات» on web and phone behind `crm_broadcasts_enabled` (exists, off): one approved
marketing template to a fixed audience, at most 20 a minute and 250 a day, only between 08:00 and
23:00 in each person's own time, through the foundation's slow lane, so lessons always go first.

## Left out

- Instagram and Messenger (no advertisement there, docs/77 §7); free text, utility templates, media
  headers, several templates or A/B in one campaign.
- A retry button: a surely failed person is picked up by the next campaign (no 7-day mark).
- Creating a campaign on the phone: the phone lists, reports, pauses, resumes and cancels.
- An offer end date on the campaign: an offer lives in the template's own approved text.
- A push per message or at the end, stored counters, delete (a draft is cancelled), the old CRM's
  campaign history (the import, docs/77 §9).

## What it stands on (read on `origin/lane/crm-base` `084cdc3c87`; confirm on develop)

Pushed, SQL only: `message_opt_outs` (`mig/20261231000100_message_opt_outs.sql`: `channel`,
`external_id`, `topic` `marketing`, `source`, `ended_at`; an open stop has `ended_at` null, one per
`(channel, external_id, topic)`); `messages.send_lane` (null or `'slow'`), `origin_kind`
(`broadcast`, `automation`, `answer`, `api`), `origin_id`, indexes `messages_origin_idx` and
`messages_slow_due_idx (scheduled_for) where status = 'queued' and send_lane = 'slow'` (`…200`); a
slow row never becomes a chat's newest (`…300`); `quiet_import()` (`…400`).

Not pushed yet (the brief's names; write the real ones in here before Task 5): the TypeScript
`queueChatMessage`, `marketingAllowed({ addresses })`, the `beforeSend` owner registry and the slow
lane's drain. **Today the sender reads no `send_lane`**: a slow row would go at normal pace with no
check. So no task that writes a campaign row into `messages` (Task 5's slice and test) is merged
before that drain and `beforeSend` are on develop. Never a second stop list, feeder or queue.

## Decided rules, with the reason

1. **Template.** Approved, `category = 'marketing'`, `line = 'chat'`, approved on the sending
   number, not in `AUTOMATIC_KEYS` (`S/send-stale.ts:122`) nor code-bound (`isCodeBound`,
   `shared/messaging/templates/author/code-bound.ts`). Reason: the automatic-messages switch and the
   follow-up stale check act on those keys and would fail a campaign row.
2. **Values.** Each `{{n}}` takes `first_name` (first word of `contacts.display_name`; a name with 7
   or more digits is no name; a fallback is required) or `text`. A `text` value holds no decimal
   digit of any script (`\p{Nd}`: Western, Arabic-Indic, Persian), 400 `param_has_number`. Values
   are fixed per person at the start. Reason: no price that is not in the academy's own text, and
   the preview is what is sent.
3. **Audience, fixed at the start.** One source: `filter` (tags any of, all of, none of; one field
   value; stages, the `stage` strings of `crm_contacts_page`, `mig/20261229000150_contact_page.sql:
   172`), `view` (a `contact_views` row, its `filters` copied at the start), `people` (≤ 1,000
   contact ids), or `group` (`package_finished`, `trial_attended`, `will_subscribe`,
   `never_answered`; rules as the old plan's §3, not exclusive). A view must be the viewer's own
   (`contact_views` are private); of its filters only `view`, `tag`, `stage`, `field` and
   `field_value` are copied, the rest (search, digits, owner, channel) refuse the view (400
   `view_not_usable`). No «everyone» value exists; an audience that does not parse is refused
   (22023), never widened.
4. **Who may be in it.** New clients (a contact with a lead and no guardian) are in. Families
   (`contacts.guardian_id` set) only when `include_families` is ticked. Never: teachers
   (`contacts.teacher_id`, `teachers` by phone), staff (`profiles.phone_e164` of a profile whose
   `role` is not `guardian` or `student` and that is not disabled), job applicants
   (`job_applicants.from_lead_id` → the lead's phone), the academy's own numbers
   (`wa_numbers.display_phone_e164`), a student's own number (`guardian_phones.student_id` set).
   The address is the guardian's primary number with `student_id` null, else their oldest such
   number, else the lead's phone. Reason: nothing to a student's number, nothing about a child
   without a person.
5. **Left out, first reason wins, each counted:** `stopped` (marketing stop on any address),
   `never_wrote` (no inbound message ever; in when `include_never_wrote` is ticked), `recent_ad`
   (an advertisement in the last 7 days), `no_address`, `wrong_number` (an earlier message to that
   address failed with 131026). The «never» people of rule 4 are not members at all. Reason: one
   list, so preview count = start count = rows.
6. **Advertisement** = a `messages` row with `origin_kind in ('broadcast','automation')` whose
   template is `marketing`, that went out or may have: `queued`, `sent`, `delivered`, `read`,
   `sent_manually`, or `failed` with `error_code` in (`uncertain`, `crm_uncertain`,
   `webhook/crm-confirm/crm-match.ts:10`) or `expired` with `attempts > 0` (`S/send-stale.ts:110`).
   A surely failed row is not one. Reason: a failed person is not punished for a week.
7. **Pace.** `per_minute` 1–20 (default 20), `day_cap` 1–250 (default 250). Per sending number and
   academy day (`academyDayStart`, `packages/time/src/zone/academy-day.ts`, turns at 03:00): the
   campaign rows of all campaigns on that number today ≤ least(the running campaign's `day_cap`,
   room). **Room** = the number's limit − ceil(1.2 × the highest day of the last 14 counted without
   campaign rows), counting distinct phones of outbound rows of that number, plus rows with
   `number_id` null on its line when it is the line's default (`wa_numbers.is_default`); limit
   unknown = 250; room ≤ 0 waits with `no_room`. Reason: lessons and campaigns share Meta's limit
   per number; lessons win.
8. **Rest hours.** 23:00–08:00 in the person's zone: `guardians.tz`, else `leads.tz`, else
   `academy_timezone`. `leads.tz` is free text: `crm_safe_zone(text)` **(new)** answers the academy
   zone for a name not in `pg_timezone_names`, so one bad zone never fails a slice. The slice takes
   nobody in rest; a row's `expires_at` is the person's next 23:00, so nothing waits into the
   night; a row that expires untried (`attempts = 0`) ends the person `stopped`,
   `not_sent_in_time`. `beforeSend` answers `wait` until 08:00 for a row whose person entered rest.
9. **Start.** The request carries the count the person saw; the server counts again in the same
   transaction; any difference is 409 `estimate_changed` with the new counts (nothing starts).
10. **Held, one bell, no automatic resume.** The job holds a running campaign when, of its last 50
    finished rows (at least 20; rows dropped by `beforeSend` are not counted), 10 % or more failed,
    or at once on 131048, 131042, 190 or 132015. Held rows still queued get `wait`; a person must
    press «متابعة». No hold is lifted by the campaign: the sender's own payment and line holds end
    by themselves (`S/hold/`). One push `broadcast_held` **(new kind)**, subject
    `broadcast:<id>:<version>`. Reason: a stop nobody hears of loses the day; a resume by itself
    could burn the number.
11. **Stop is at once.** `beforeSend` asks `marketingAllowed` again and answers `drop` for a person
    who stopped, wrote to us after the start, became a family without the tick, or whose campaign
    is cancelled; paused and held answer `wait`. Codes, reminders and reports never pass this owner.
12. **Not sent twice.** `messages.dedup_key = 'broadcast:<id>:<contact>'` (unique today); `unique
    (broadcast_id, contact_id)` and `unique (broadcast_id, channel, external_id)` on people; a row
    that ends `uncertain`, `crm_uncertain` or tried-and-expired is «غير مؤكد» and no button sends it
    again; staff cannot retry (`S/retry-refusal/`), mark sent or hand off (`routes.sentManually`,
    `routes.handOff`, `api/messaging/whatsapp/messages/messages.controller.ts: 49,71`) a campaign
    row (refusal `broadcast_row` **(new)**, read by `origin_kind`).
13. **Results from rows**, never counters: sent, delivered, read, failed with Meta's reason in
    words (`sendErrorReason`, `cc/core/errors/send-error.ts`), answered within 7 days
    (`replied_at`), asked to stop (a stop of that address after `sent_at`), «غير مؤكد».
14. **«أرسل لي نسخة»** sends one row to the viewer's `profiles.phone_e164`, counted in the day,
    `origin_kind 'broadcast'`, `origin_id` the campaign, key `broadcast:test:<id>:<tests_sent>`;
    `crm_broadcast_test` refuses within 60 s of `last_test_at` (429 `test_too_soon`) under lock 852.
    `beforeSend` sends a test row unless rest hours; it is never counted in the results.
15. **Who.** Every campaign route: `@CrmSection('broadcasts')`, then `broadcast.send` and the admin
    base role checked in the service, as `C/contacts/access/crm-contacts-access.ts` does, and again
    in SQL (`crm_inbox_scope(p_viewer, null)`, `crm_inbox_holds(role, 'broadcast.send')`,
    `mig/20261229000150_contact_page.sql:40`, `mig/20261227000130_inbox_page.sql:26`). Names,
    numbers and the CSV need `inbox.read` and `crm_inbox_scope(...).everyone`, else counts only
    (403 `needs_inbox_read`). Tagging needs `contacts.edit`. Teachers and sales get nothing. The
    one exception is the number's daily limit (`settings.write`, not section-gated).
16. **Switch off.** At once `beforeSend` answers `wait` for every campaign row (it reads the
    switch); the next job pass (≤ 60 s) calls `crm_broadcasts_pause_all('section_off')`, which needs
    no version, so it is never refused: running → paused, scheduled → draft. The sections service is
    not changed and does not import this module. On again resumes nothing. Every route 404.

## The old plan, rule by rule

| Old rule (docs/77-crm-broadcasts-plan, removed)            | Now                                                               | Why                                               |
| ---------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------- |
| §1 marketing templates on the chat line, excluded keys     | kept (rule 1)                                                     | same rows, same sender                            |
| §2 values first_name, text, offer_end, 1,024 limit         | changed: no `offer_end`, no digits in `text`, limit kept          | no price outside the academy's text; no offer end |
| §3 four exclusive groups, contacts ≤ 100, one tag          | changed: filter, view, people ≤ 1,000, groups not exclusive       | the 7-day gap already stops crossing              |
| §3 reasons `staff`, `teacher`, `own_number`, `test_person` | changed: never members (rule 4)                                   | not chosen, so not counted as left out            |
| §3 `running_family`, `lost_lead`, `wrote_recently`         | dropped                                                           | families are opt-in; stages filter leads          |
| §3 409 only when more people                               | changed: any difference, `estimate_changed`                       | the person confirms the count they saw            |
| §4 own feeder every 30 s, 5 rows, phone locks first        | changed: slice into the slow lane, same lock idea                 | the foundation owns the pace                      |
| §4 academy hours 10–21                                     | changed: 08–23 in the person's zone                               | per-person rest hours                             |
| §4 daily cap 500 setting                                   | changed: 250 and the room formula                                 | Meta's limit is shared with lessons               |
| §5 nobody twice (table)                                    | kept, keyed `broadcast:<id>:<contact>`                            | one message per cause                             |
| §6 reconcile own rows each pass                            | kept for holds and `replied_at`                                   | rows are the truth                                |
| §7 stops and cancelling queued rows                        | changed: `beforeSend` wait or drop                                | no update of foreign rows                         |
| §8 staff reply delay bound                                 | dropped                                                           | the slow lane yields to every other row           |
| §9 empty balance, lift the hold on resume                  | changed: held on 131042; no lift by the campaign                  | a guessed lift could release lesson rows early    |
| §10 no bell per row, one stop bell                         | kept (rule 10)                                                    | silence for rows, one bell per hold               |
| §10 retry with codes                                       | dropped                                                           | Meta's per-person limit; next campaign takes them |
| §11 opt-out columns on identities, backfill                | dropped                                                           | the foundation's `message_opt_outs`               |
| §12 states                                                 | changed: draft, scheduled, running, paused, held, done, cancelled | held is its own state                             |
| §13 test, copy, tag                                        | kept: test (rule 14), «تكرار»; tag kept                           | campaigns of several groups                       |
| §14 admin base, counts only without `inbox.read`           | kept (rule 15)                                                    | privacy                                           |
| Choice 10 whole flow on the phone                          | changed: no creating on the phone                                 | the audience step does not fit                    |
| Choice 18 a campaign never opens a closed chat             | kept, in the foundation                                           | slow rows never lift a chat                       |

## Data (migrations `20270102000100`–`199`, or the first free day after `lane/crm-base`)

Each file: `set local lock_timeout = '5s'`, a MANUAL ROLLBACK header, safe to run twice, empty
`search_path` on definers, `revoke all` from `public, anon, authenticated`, `grant execute` to
`service_role`. Load **supabase-postgres-best-practices** before writing any SQL.

- `…100_broadcast_tables.sql` **(new)**:
  - `crm_broadcasts (id uuid pk, name text not null default 'حملة جديدة' check 1–80, sender_key
    uuid → wa_numbers on delete restrict, template_key text, params jsonb not null default '{}',
    audience jsonb, state text not null default 'draft' check in (7 states), wait_reason text check
    in ('rest', 'day_cap', 'no_room', 'sender_busy', 'section_off'), starts_at timestamptz,
    started_at, started_by uuid → profiles on delete set null, finished_at, per_minute int not null
    default 20 check 1–20, day_cap int not null default 250 check 1–250, people_total int, left_out
    jsonb not null default '{}' (count per reason), held_reason text, imported boolean not null
    default false, tests_sent int not null default 0, last_test_at timestamptz, copy_of uuid,
    created_by, created_at, updated_at, version int not null default 1)`. Checks: `held_reason` iff
    held; a non-draft has `sender_key`, `template_key`, `audience` and `people_total`. A draft may
    lack them, so `POST` needs no body. `sender_key` is the sending `wa_numbers.id` (a chat-purpose
    number); the slice writes it as `messages.number_id` with `line = 'chat'`.
  - `create unique index crm_broadcasts_one_running on crm_broadcasts (sender_key) where state =
    'running'`; `(state, starts_at)`; `(created_at desc, id desc)`.
  - `crm_broadcast_people (id uuid pk, broadcast_id → crm_broadcasts on delete cascade, contact_id
    uuid not null, channel conversation_channel not null default 'whatsapp' check = 'whatsapp',
    external_id text not null (E.164 check), params jsonb not null, state text check in ('waiting',
    'queued', 'left_out', 'stopped'), reason text, message_id uuid, replied_at timestamptz,
    created_at)`; `unique (broadcast_id, contact_id)`, `unique (broadcast_id, channel,
    external_id)`; checks `reason` iff left_out or stopped, `message_id` set iff queued (a stopped
    person may keep its `message_id`); indexes
    `(broadcast_id, state, id)`, `(message_id) where message_id is not null`. No FK on `contact_id`
    or `message_id`: a merge deletes a contact and must not lock these rows.
  - RLS on, no policy, `revoke all` from `anon, authenticated` (pattern
    `mig/20261123000100_domain_events_outbox.sql:40-41`); every read through a `service_role` RPC.
- `…110_broadcast_indexes.sql` **(new)**: one index on `messages`, `(number_id, created_at) where
  direction = 'outbound'` (the room); the campaign's own rows use the foundation's
  `messages_origin_idx`. Plain `create index` inside the migration transaction, as
  `mig/20261229000610_messages_app_send_open_idx.sql` and `20261106000400` did: it holds a SHARE
  lock (writes wait) for the build. Task 2 measures the build in CI over a seeded 50,000-row
  `messages`; above 2 s the index moves to its own file applied by the owner at a quiet hour.
- `wa_numbers.meta_daily_limit int null check (meta_daily_limit between 250 and 1000000)` **(new)**
  in the same file; null = 250.
- `…120_broadcast_audience.sql`: `crm_broadcast_audience(p_rules jsonb, p_include jsonb, p_only
  uuid[]) returns table (contact_id uuid, external_id text, reason text)` **(new)**: one row per
  member, `reason` null = in. `p_only` re-checks a batch. Plus `crm_broadcast_room(p_number uuid,
  p_zone text) returns int` **(new)** (rule 7, distinct phones per academy day), and
  `crm_safe_zone(p_zone text) returns text` **(new)** (rule 8).
- `…130_broadcast_move.sql`: `crm_broadcast_move(p_id uuid, p_actor uuid, p_from text, p_to text,
  p_version int, p_seen jsonb) returns jsonb` **(new)**, the only state writer. Compare and set on
  `(state, version)`; a stale call returns `{ changed: false, state, version }`. From draft to
  scheduled or running it inserts the people from `crm_broadcast_audience` and compares the counts
  with `p_seen` in the same transaction (rule 9). One audit row per change in the same function
  (`audit_log`: `broadcast_started`, `…_paused`, `…_held`, `…_resumed`, `…_done`, `…_cancelled`,
  `…_unscheduled`), ids and counts only. It takes lock 852 first (the slice's order). Moves: draft
  → scheduled | running | cancelled; scheduled → draft (deletes its people) | running | cancelled;
  running → paused | held | done | cancelled; paused, held → running | cancelled. People are
  written at the press, for «now» and for a time alike; the job's scheduled → running at
  `starts_at` re-checks each person in the slice anyway. A scheduled campaign whose sender already
  has a running one stays scheduled with `wait_reason 'sender_busy'`; the start route answers 409
  `sender_busy` only for «now».
  `crm_broadcasts_pause_all(p_reason text) returns int` **(new)**: lock 852, running → paused and
  scheduled → draft, no version, audited (rule 16).
- `…140_broadcast_slice.sql`: `crm_broadcast_slice(p jsonb) returns jsonb` **(new)**. Lock order:
  (1) `pg_advisory_xact_lock(852, 0)`, one campaign writer for the academy (851 is phase 5's);
  (2) the running campaigns `for update`; (3) people `waiting` `for update skip locked`, ordered by
  id, at most per_minute − own rows still queued, and never past least(day_cap, room) − today's
  rows of that number; (4) resolve each person's live contact from `contact_identities` by
  `external_id` (no live identity: `stopped`, `contact_gone`), then re-check them with
  `crm_broadcast_audience(…, p_only)`, `crm_marketing_allowed` (correction 1) and rest hours;
  (5) `pg_advisory_xact_lock(850, hashtext(phone))` in `hashtext(phone), phone` order (the order of
  `crm_contacts_merge` and the thread-summary trigger); (6) insert the `messages` rows with exactly
  the columns `queueChatMessage` writes: `direction 'outbound'`, `status 'queued'`, `channel
  'whatsapp'`, `phone_e164`, `number_id = sender_key`, `line 'chat'`, `lead_id` and `guardian_id`
  of the contact, `template_key`, `template_params` (the person's `params`), `scheduled_for
  now()`, `expires_at` the person's next 23:00, `created_by` null, `send_lane 'slow'`,
  `origin_kind 'broadcast'`, `origin_id`, `dedup_key 'broadcast:'||id||':'||contact_id`, `on
  conflict (dedup_key) do nothing returning id`, then one select by `dedup_key` for the rows that
  already existed, so every queued person gets its `message_id`; (7) mark people queued. One
  transaction. Reconcile, same call, own rows only (by `messages_origin_idx`): people whose row
  failed with `error_code 'dropped'` or expired untried → `stopped` with the reason; `replied_at`
  for at most 200 people with an inbound row within 7 days after `sent_at`; it returns per
  campaign the rows added and the hold facts (last 50 finished, codes seen).
- `…150_broadcast_reads.sql`: `crm_broadcast_preview(p_viewer, p_id)` (counts by reason, one sample
  name only with `inbox.read`), `crm_broadcast_counts(p_viewer, p_ids uuid[])`,
  `crm_broadcast_people_page(p_viewer, p_id, p_outcome, p_after uuid, p_limit)` (keyset on id),
  all **(new)**, outcomes computed from the people row joined to its message row.
- `…160_broadcast_push_kind.sql`: `alter type public.push_kind add value if not exists
  'broadcast_held'`, alone (form of `mig/20261228000700_app_update_push_kinds.sql`). A new kind also
  goes in `packages/catalog/src/enums/messaging.ts`, the notification catalogue
  (`shared/notifications/catalogue/catalogue.other.ts`), its `kind-permissions.ts`, and the phone's
  route map (`phone/core/push/notification-route/`), in Task 3.

Rollback: drop the functions, the indexes, then the tables; the `wa_numbers` column stays (expand
only, harmless unread). Run after the code rollback. `packages/db/src/types.ts` by hand.

## Contracts (`shared/messaging/chat/crm/broadcasts/` (new), exported from `crm/index.ts`)

- `BROADCAST_STATES`, `PEOPLE_STATES`, `LEFT_OUT_REASONS`, `BROADCAST_OUTCOMES`, `HOLD_REASONS`
  (`fail_rate`, `spam_limit`, `no_balance`, `token`, `template_paused`): named `z.enum`s.
- `broadcastAudienceSchema`: `z.discriminatedUnion('kind', [filter, view, people, group])` with
  `z.strictObject`; `people.contact_ids` 1–1,000 unique ids; `include: { families: boolean,
  never_wrote: boolean }`.
- `broadcastParamsSchema`: `z.record(z.string().regex(/^\d+$/), z.discriminatedUnion('source',
  [{ source: 'first_name', fallback 1–30 }, { source: 'text', value 1–60, no digit }]))`.
- `broadcastDraftPatchSchema`, `broadcastStartSchema { version, seen: { total, left_out },
  starts_at? }`, `broadcastMoveSchema { from, to, version }`.
- Answers grow (`z.object`), requests stay strict (`z.strictObject`); every list carries
  `server_now`. An unknown state or outcome word on an installed phone shows the row closed and
  read-only, never as running.
- `isBroadcastRow(row)` reads `origin_kind === 'broadcast'`.
- `crmBroadcastRoutes` (the routes as one shared contract, as `crmContactsBulkRoutes`), and
  `WAIT_REASONS` (`rest`, `day_cap`, `no_room`, `sender_busy`, `section_off`).

## Routes (`@CrmSection('broadcasts')`, `broadcast.send`, admin base; the last row aside)

| Route                                                        | Answer and errors                                                                               |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| `GET /crm/broadcasts?state=&cursor=`                         | 25 a page, counts, today's rows, cap, room, `server_now`                                        |
| `POST /crm/broadcasts` `{ contact_ids? \| copy_of? }`        | 201 `{ id }` draft                                                                              |
| `GET /crm/broadcasts/:id`                                    | the campaign, counts, `server_now`                                                              |
| `PATCH /crm/broadcasts/:id` `{ version, … }`                 | draft only; 409 `not_draft`, `stale`                                                            |
| `GET /crm/broadcasts/:id/preview`                            | counts by reason, sample, filled body                                                           |
| `GET /crm/broadcasts/templates`                              | usable templates (rule 1)                                                                       |
| `POST /crm/broadcasts/:id/test`                              | 202; 409 `no_phone`, 429 `test_too_soon`                                                        |
| `POST /crm/broadcasts/:id/start`                             | 202; 409 `estimate_changed` (new counts), `empty_audience`, `template_not_ready`, `sender_busy` |
| `POST /crm/broadcasts/:id/move`                              | 200; 409 `state_changed` (state, version)                                                       |
| `POST /crm/broadcasts/:id/tag` `{ tag_id, who }`             | 200 `{ added, skipped }`; 403 `no_tag_right` (`contacts.edit`)                                  |
| `GET /crm/broadcasts/:id/people?outcome=&cursor=`            | 25 a page; 403 `needs_inbox_read`                                                               |
| `GET /crm/broadcasts/:id/people.csv`                         | admin base only; 403 `needs_inbox_read`; audited `broadcast_exported`                           |
| `PUT /admin/crm/numbers/:id/daily-limit` `{ limit \| null }` | `settings.write`, not section-gated; audited                                                    |

## Job and events

- `CrmBroadcastsJob` **(new)**, `@BackgroundJob({ name: 'crm-broadcasts', kick: 'kick' })`
  (`apps/api/src/config/role/background-job/background-job.ts:80`), a `TickerJob` every 60 s, kicked
  by the start and resume routes (never by its own event). `// poll: a scheduled time, a rest hour
  ending and a free minute of pace have no event`. Pass: gate on, else return; compute `day_start`,
  rooms (`crm_broadcast_room` once per number per academy day, kept in memory) and the scheduled
  moves; one `crm_broadcast_slice` call; for each hold fact a `crm_broadcast_move(running → held)`
  and its push; then wake the sender's slow lane (correction 4). A finished campaign (no waiting,
  nothing queued) moves to done. Switch off: one `crm_broadcasts_pause_all('section_off')`, then
  return. Logs carry ids and counts, never a phone.
- `beforeSend` owner `BroadcastBeforeSend` **(new)** for `origin_kind = 'broadcast'` (rules 8, 10,
  11, 16), one batched read per call, no await in a loop. It only reads; it writes no row (the
  sender holds the phone lock then, and a write could meet the slice the other way round).
- Event `broadcast.updated { broadcast_id }` **(new)**, from `crm_broadcast_move` and a slice that
  changed rows, never per person; in `shared/schemas/events/events.schemas.ts`,
  `apps/api/src/common/infra/domain-events/event-handlers.ts` and a new
  `events.broadcasts.test.ts`, all in Task 3, before any SQL tells it. Its id comes from
  `gen_random_uuid()` or `domain_event_id(key)` (`mig/20261218000250_lesson_room_events.sql:23-30`,
  an md5 with the version and variant bits set), never a raw `md5(...)::uuid`: develop parks every
  event whose id is not an RFC 9562 uuid (envelope `z.uuid()`, `shared/schemas/events/
  events.schemas.ts:5`; `event-transport.outbox.adapter.ts:113`). The automations plan repairs the
  five producers that still cast a raw md5.
- Bells: the sender's per-row failure pushes (`S/message.worker.ts`, reading `DueMessage` from
  `S/sender.due.ts` and `S/sender.repo.ts`) and `WebhookStatusService.pushFailed` skip rows where
  `isBroadcastRow`; `DueMessage`, `OutboundRow` and their selects gain `origin_kind`. The per-line
  pause push stays.

## Screens (layout from the boards; words below)

- **Web** `web/features/crm/campaigns/` (new domain folder `features/crm/`; `features/messaging` has
  11 folders): `CampaignsPage/`, `CampaignPage/` (wizard while draft, report after),
  `CampaignWizard/` (`AudienceStep/`, `MessageStep/`, `ReviewStep/`), `CampaignReport/`,
  `ReasonsDialog/`, `TagDialog/`. Routes `web/routes/admin/(crm)/campaigns/index.tsx` and `$id.tsx`
  **(new group folder)**. Kit: `Page`, `tabs`, `Dialog`, `InlineConfirm`, `FormAlert`, `StackedBar`
  (list rows only), `RadioChips`, `Select`, `sticky-bar`, `EmptyState`, `query-state`, `Toast`; the
  table is the app's `web/components/data-table/DataTable.tsx`. The step bar is booking's
  `WizardSteps`, moved to web-kit first with its showcase (no third copy).
- List: title «الحملات», «حملة جديدة»; state tabs; one table; a row's menu: «تكرار», «إيقاف مؤقت»
  or «متابعة», «إلغاء الحملة». The «اليوم» line: rows today, cap, room.
- Report: outcome chips with counts (one chart: the stacked bar), one people table with «فتح
  المحادثة», a held `FormAlert` with its reason and «متابعة», «تنزيل CSV» in the menu.
- **Phone** `phone/inbox/leads/campaigns/` **(new)**, routes `apps/staff-mobile/app/(tabs)/more/
  campaigns/{index,[id]}.tsx`, a row `phone/more/sections/CampaignsMoreRow/` (admin tree): list of
  cards (`LazyList`), report with chips and `Notice`, actions in `MenuSheet`, loading
  `SkeletonCard`, errors `ErrorState` (all `packages/mobile-kit/src/ui/`).
- States, both apps: switched off (the contacts' off screen pattern, no request), no right, loading
  skeleton, error with retry, empty list, empty tab, no usable template, offline (the last list
  with «آخر تحديث»; writes refused with the offline words), counts only.

## Words (Modern Standard Arabic, `crm.campaigns.*`)

«الحملات» · «حملة جديدة» · «اسم الحملة» · states «مسودة / مجدولة / قيد الإرسال / متوقفة مؤقتًا /
موقوفة للمراجعة / انتهت / ملغاة» · «سيصل إلى {n} · ويُستبعد {m}» · reasons «طلبوا إيقاف الرسائل
التسويقية / لم يراسلونا قط / وصلتهم رسالة تسويقية خلال 7 أيام / لا رقم واتساب / الرقم خاطئ من قبل» ·
ticks «ضمّ العائلات المسجلة» and «ضمّ من لم يراسلونا قط» · «لا يُرسل شيء بين 11 مساءً و8 صباحًا
بتوقيت كل شخص» · «أرسل لي نسخة» · outcomes «في الانتظار / في الطابور / أُرسلت / وصلت / قُرئت / فشلت
/ غير مؤكد / مستبعد / أُوقف» · «غير مؤكد: ربما وصلت، فلا تُرسل مرة أخرى. افتح المحادثة للتأكد.» ·
«تغيّر العدد قبل قليل: {n} بدل {old}. راجع ثم أكّد.» · held «أوقفنا الحملة: {reason}. راجعها ثم اضغط
«متابعة».» · «لا يُسمح برقم في النص الثابت؛ الأسعار تأتي من نص القالب المعتمد.» Changed texts:
`crmSections.rows.broadcasts.name` «البث» → «الحملات»; its `extra` → «حد يومي: 250 رسالة»;
`permissions.items.broadcast.send` «إرسال البث» → «إرسال الحملات»; English beside each.

## Tasks (in order; each test first, red, then green, then a push)

1. **Plan** (this file). Done.
2. **Shared and the event kind.** Files: `shared/messaging/chat/crm/broadcasts/*` (new: schemas,
   enums, `crmBroadcastRoutes`, `isBroadcastRow`, the outcome map), `crm/index.ts`; the event kind
   in `shared/schemas/events/events.schemas.ts`, `apps/api/src/common/infra/domain-events/
   event-handlers.ts` (every kind is listed there or the api does not compile) and
   `events.broadcasts.test.ts` (new); the push kind in its four places (Data, `…160`);
   `broadcast_row` in `RETRY_REFUSALS`
   (`shared/messaging/chat/message-view/message-retry.schemas.ts`) and its words; builders
   `aBroadcast()`, `aBroadcastPerson()` (new, `shared/testing/`); i18n in both files and the three
   changed texts. Failing first: strict requests refuse extra keys, answers accept them, a digit of
   any script in `text` refused, every enum word in both files. Needs: nothing.
3. **DB.** Files: `mig/…100`–`…160` (new); `packages/db/src/types.ts`; text tests in
   `C/broadcasts/tests/` (new); SQL specs `e2e/tests/messaging/crm-broadcast*.sql.spec.ts` (new),
   each under `developOnly` in `e2e/areas.json` in this task. Failing first: the migration text
   tests (`lock_timeout`, rollback header, revokes, `search_path`), then «Tests, SQL». Needs: 2,
   `lane/crm-base`'s four migrations on develop, and correction 1.
4. **API without sending.** Files: `C/broadcasts/{list,draft,report,store,access}/` (new; only the
   folders with a controller are Nest modules), `C/index.ts`, `S/retry-refusal/`,
   `messages.controller.ts` (the two refusals), the bell sites with `DueMessage` and `OutboundRow`,
   `access-before.json`, the contracts snapshot. Failing first: «Tests, http» for every route but
   start, move, test; the pure `room.ts`, `rest-hours.ts` (in `shared/messaging/chat/crm/
   broadcasts/`, so the automations plan reuses it), `hold-rule.ts`, Stryker. Needs: 2, 3.
5. **API sending.** Files: `C/broadcasts/{run,job,send-check}/` (new), the start, move and test
   routes, `BroadcastBeforeSend`. Failing first: the job skips while off and pauses all once; a
   `wait`, `drop` and `send` answer per rule; the hold rule's bell once per hold. Needs: 4 and the
   foundation's TypeScript part on develop (`queueChatMessage`, `beforeSend`, the slow lane's
   drain and kick). Never merged before them: today the sender would send these rows at once.
6. **Client core.** Files: `cc/messaging/templates/crm/broadcasts/` (new: keys, one `queryOptions`
   per endpoint, `staleTime` 30 s, writes, error words, the live map for `broadcast.updated`).
   Failing first: keys, a malformed payload refreshes nothing, each 409 has words. Needs: 2.
7. **Web.** First move booking's `WizardSteps` (`web/features/teaching/booking/WizardSteps.tsx`) to
   `packages/web-kit/src/components/ui/layout/wizard-steps/` with its showcase, booking and the
   contacts import using it. Then the screens, the nav, `ADMIN_PAGES`, the contacts bulk bar action
   «حملة» (it creates a draft from the picks). Failing first: every state of «Screens», each step,
   the 409s, the confirm, counts only, 44 px, RTL, LTR, dark. Design review (the three skills).
   Needs: 6.
8. **Phone.** Files as in «Screens». Failing first: each screen's states, the menu actions,
   offline, counts only, an unknown state word, 44 px. Design review. Needs: 6.
9. **Ship.** Browser spec `e2e/tests/messaging/crm-campaigns.spec.ts` (draft → test → start → held
   on a stubbed 131042 → resume once), `e2e/areas.json`, scroll areas, pictures at 1280 and 390 px.
   docs/77 §4 and §8 name these tables (`crm_broadcasts`, `crm_broadcast_people`, not the design's
   `broadcasts`, `broadcast_recipients`) and point here. One draft PR; CI green; never merged by
   the builder.

## Tests

- **Unit and property** (shared, api): rest hours across zones and both clock changes (property:
  no instant in 23:00–08:00 local passes), a bad zone name falls back; room never above the limit;
  the hold rule at 19 rows, 4/50, 5/50 and each code; the outcome map total over every message
  state and error code. Stryker on `room.ts`, `rest-hours.ts`, `hold-rule.ts`, `before-send.ts`, the
  schemas and the outcome map.
- **SQL, two connections** (`e2e/support/messaging/crm-contacts/race.ts`): two slices at once →
  each person once; a session killed mid slice leaves nothing half done; a merge beside a slice (no
  40P01) and a merged person ends `contact_gone`; two starts on one sender → one `sender_busy`; two
  moves with one version → one change; pause-all beside a slice; preview count = start count =
  rows; a row that already existed still gets its `message_id`; the index build time over 50,000
  rows; EXPLAIN over 5,000 contacts for the audience, the slice and the reads; RLS catalogue.
- **http per role** (fakes): every route 404 while off and no repo call; admin, admin-based custom
  role with and without `inbox.read`, sales, teacher, assistant; the 409s.
- **e2e**: Task 9, against `tools/wa-stub` only.

## With the switch off

Routes 404; nav, More row and contacts action hidden; `beforeSend` waits at once, the job pauses
all within a minute; data stays. The changed texts and `broadcast_row` act whatever the switch.

## What can start when

Today: Tasks 1, 2 and Task 7's `WizardSteps` move. After `lane/crm-base`'s migrations: Tasks 3,
4, 6, 7 and 8. After its TypeScript part (`queueChatMessage`, `beforeSend`, slow drain): Task 5,
then 9. Phase 5 is not needed: stages are the contacts' `stage` strings (a custom-pipeline
filter comes after it).

## Corrections to the foundation (for `lane/crm-base`)

1. Give `marketingAllowed` a SQL twin the slice can call in its transaction:
   `crm_marketing_allowed(p_channel text, p_external_ids text[]) returns boolean`, false when any
   open `message_opt_outs` row (`ended_at` null, topic `marketing`) matches; `service_role` only.
2. Fix `beforeSend`'s answer: `{ kind: 'send' } | { kind: 'wait', until: instant } | { kind:
   'drop', reason }`. A wait sets the row's `scheduled_for = until`, so a waiting row never takes
   one of the 5 slow places; a drop writes `status 'failed'`, `error_code 'dropped'`, `error_text`
   the reason, `attempts` unchanged; an owner that throws is a wait of 5 minutes, never a send. The
   owner gets the batch's rows at once.
3. Ask `beforeSend` for every row with an `origin_kind`, in whatever lane it waits.
4. Export a kick for the slow lane (`MessageSender.kick({ lane: 'slow' })`); today the lanes are
   `chat` and `main` (`S/drain/lanes.ts`).
5. `message_opt_outs_whatsapp_e164` allows 7 digits (`{6,14}`); the platform's `e164` domain
   (`mig/20261001000001_enums.sql:21`) needs 8 (`{7,14}`). Use the domain's pattern.
6. Define «nothing else of that number is due» for rows with `number_id` null: they count for the
   line's default number.

## Folder counts (develop `c0c0dd67` and the two lanes; measure again)

`C/`: 6 folders with `lane/crm-answers`' `ai/`; the four plans make it 11. `C/broadcasts/`: 8
folders, `tests/`, `index.ts`. Room left: `shared/…/crm/` 4 folders, `cc/…/crm/` 3 folders and 3
files, `web/features/` 7 (adds `crm/`), `web/routes/admin/` 8 (adds `(crm)/`), `phone/inbox/leads/`
4, `phone/more/sections/` 2 folders and 9 files.

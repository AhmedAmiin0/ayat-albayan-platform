# 77 · The CRM inside the platform: build plan (phase 6, broadcasts)

> Executors: build task by task, test first (rule 14); steps use checkboxes. Read the design
> (`docs/77-crm-into-platform.md` §4, §5, §7, §8, §11), the phase 3 and phase 5 plans
> (`docs/77-crm-contacts-plan.md`, `docs/77-crm-pipeline-plan.md`) and the boards
> `docs/design/crm/Broadcast*.dc.html` first. Layout follows the boards; where a board shows data
> the platform does not hold, this plan wins. It builds only §11 item 6.
> Code references: `api/` = `apps/api/src/modules/`, `S/` = `api/messaging/whatsapp/sender/`,
> `C/` = `api/messaging/numbers/crm/`, `web/` = `apps/staff-web/src/`,
> `WK/` = `packages/web-kit/src/components/ui/`, `MK/` = `packages/mobile-kit/src/ui/`,
> `phone/` = `apps/staff-mobile/src/`, `mig/` = `packages/db/supabase/migrations/`,
> `shared/` = `packages/shared/src/`, `cc/` = `packages/client-core/src/`. **(new)** marks a name
> this phase creates; every other name exists on develop at `0412b9fd` or on the phase 5 branches
> (`origin/feat/crm-deals`, which holds `origin/feat/crm-pipeline-checked`).

**Goal:** «البث» on web and phone behind `crm_broadcasts_enabled` (exists, default off): pick one
group of people, one approved marketing template on the chat line, a time and an offer end, check
the count and the reasons people are left out, send a test to one's own number, then send in small
batches inside the academy's hours and under a daily cap, with a report per person that keeps
Meta's reason, a retry for what surely did not go out, a copy for the next campaign, and a tag for
the group. A campaign of several groups must be repeatable with no other tool and no hand-written
SQL.

**Architecture:** two tables. `broadcasts` holds the draft and the state; `broadcast_recipients`
holds one row per person, made inside the database from one audience function. A worker job, the
**feeder**, calls one SQL function every 30 s. Under one lock it re-checks a few waiting people of
every running broadcast with the same audience function, inserts at most 5 template rows into
`messages` (the existing queue) and marks those people queued, in one transaction. The sender sends
them like any other chat-line template. The report is read from the recipient rows joined to their
message rows, so a count always equals the rows. One event kind, `broadcast.updated`, refreshes the
open screens.

**Tech:** as in phase 5. No new dependency on web or phone. Phone is JS only (OTA).

## Left out (one line each)

- Instagram and Messenger: Meta allows no broadcast there (docs/77 §7).
- Utility templates, text messages, media headers and link buttons that need a value.
- Several templates or A/B in one broadcast: one template per group, so a campaign of four groups is
  four broadcasts, made quickly with «تكرار».
- An audience builder with AND/OR: four fixed groups, picked contacts and one tag cover the
  campaign; the rules are a closed list of named reasons.
- A per-person send time zone: the academy's hours apply to everyone.
- Meta's messaging tier and a pace taken from it: the daily cap is a setting.
- Counters stored on the broadcast: counts come from rows (a late webhook can move a row back from
  sent to queued, queue map §12).
- A bell per failed message, and a summary bell at the end (choice 4).
- A confirmation message to a person who sent a stop word (none exists today).
- A delete for broadcasts: a draft is cancelled, history stays.
- A chart on the phone: the phone has none on purpose; one line of counts and the outcome chips.
- Editing the template from the wizard: templates are written on the existing templates screens.
- The old CRM's broadcast history: it comes with the import (docs/77 §9), not here.

## Decided rules, with the reason

### 1. Which template

- Usable = `message_templates.status = 'approved'`, `line = 'chat'`, `category = 'marketing'`, no
  document header, no link button with `{{1}}`, approved on the number that sends
  (`message_template_numbers` when `number_id` is set), and its key not in `p_excluded`. One read in
  SQL, **`crm_broadcast_templates(p_excluded text[])` (new)**, serves the picker and the feeder. The
  API fills `p_excluded` from the TypeScript lists that already decide it, `isCodeBound`
  (`shared/messaging/templates/author/code-bound.ts:15-22`) and the own-button templates
  (`shared/messaging/templates/restricted-templates.ts:22-26`), so no list is copied into SQL.
  `p_excluded` also holds every key of `AUTOMATIC_KEYS` (`S/send-stale.ts:122`; reminders,
  `follow_up_slots`, `renewal_due`, `lesson_rating`): the automatic-messages switch fails a queued
  row of those keys with `created_by` null (`S/sender.due.ts:82-96`), and `staleReason` drops a
  `follow_up_slots` row that carries a `lead_id` (`S/send-stale.ts:48-53`). A broadcast row has
  both, so such a template must never be picked, even if Meta approves it as marketing later.
  Reason: these are the rows the sender will send (templates map §4); the owner chose marketing only
  (choice 1).
- The template sync is not touched. It never writes `category`
  (`api/messaging/whatsapp/templates/sync/template-sync.ts:87-109`), and it need not: both approved
  marketing templates already say `marketing`, and a template written on the platform stores its
  category. No code in this phase writes `message_templates.status` or `message_template_numbers`.
- The picker is empty when no template passes; its empty state says what to do.

### 2. Variables

- Each `{{n}}` of the body gets a source: `first_name` (the person's first name), `offer_end` (the
  broadcast's `expires_at` as a day and month in the academy's zone, so the text and the real end
  never differ), or `text` (a fixed value). `first_name` needs a fallback text. Stored on the
  broadcast as `params jsonb` (zod `broadcastParamsSchema` (new)).
- One SQL function fills them per person, **`crm_broadcast_fill(p_params, p_name, p_offer_end)`
  (new)**: the first word of `contacts.display_name`; a name with 7 or more digits (Arabic digits
  too) is no name, as `crm_pipeline_name` (`mig/20261230000100_pipeline_cards.sql:37-43`, phase 5);
  empty → fallback. `offer_end` is formatted by the API (`packages/time` formatters) and passed in.
  Values are cleaned as `sendableTemplateParams` does (no line break, tab or 5 spaces), and cut to
  30 characters for a name and 60 for a fixed text. The preview, the test and the feeder call the
  same function, so the preview is what is sent. The body plus the longest values must stay under
  1,024 characters; the API refuses a draft that can break it (`body_too_long`).
- The row stores `template_key` + `template_params`, `body` null. Reason: the chat then draws it
  like any template message, with footer and buttons (templates map §5, trap 6), so the message is
  found in the person's chat (choice 11).

### 3. The audience: one function, named reasons

**`crm_broadcast_audience(p_rules jsonb, p_run jsonb, p_only uuid[])` (new)**, `service_role` only, returns
`(contact_id, phone_e164, group_key, reason)`; `reason` null = included. It is the only rule: the
preview counts its rows by reason, the start inserts its rows, and the feeder calls it again for each
batch with `p_only` = the batch's contacts. So a count always equals what is sent.

- `p_run` holds the instants and ids of the call: `day_start` (the start of today in the academy's
  zone, always passed by the API) and, in a batch, `broadcast_id` and `started_at`.
- **The group decides once.** Who belongs to the source is read when the recipients are inserted.
  A batch check (`p_only`) reads the reasons only, never the group again. Reason: a failed or
  cancelled broadcast message is itself the newest message of the chat (`thread_summaries` takes
  any status, `mig/20261229000620_thread_summary_ticks.sql:52-60`), so a second look at
  `never_answered` would leave out everybody a retry or a resume puts back. What changes later is
  caught by a reason: who bought is `running_family`, who wrote is `wrote_recently`.
- **Days are whole academy days**: «N days» is today and the N − 1 days before it, counted from
  `day_start`. So a count does not move by itself between the review and the confirm.

- `p_rules` is parsed by zod in the API (`broadcastAudienceSchema` (new), a discriminated union)
  **and** checked again in SQL: an unknown key, a missing group or an empty list raises 22023.
  There is no «everyone» value at all; a rule that cannot be read is refused, never widened (unlike
  a saved contacts view, contacts map trap 2).
- Sources (exactly one per broadcast):
  - `group`: `package_finished`, `trial_attended`, `will_subscribe` (with an optional `tag_id`
    once tags exist), `never_answered` (with `days`, default 2). Groups are exclusive in that order:
    a person belongs to the first one that matches, so the four broadcasts of a campaign never
    cross.
  - `contacts`: up to 100 contact ids picked on the contacts page (the bulk cap).
  - `tag`: one tag id (hidden while no tag exists).
- Group rules (choices 8 and 9), per person through every student of the family, the lead's
  `converted_guardian_id`, and `guardian_phones` by any of the person's numbers:
  - `package_finished`: a student in `pending_renewal`, `expired` or `churned`.
  - `trial_attended`: a held trial lesson, by the predicate of
    `mig/20261015000442_student_statuses_reclassify.sql:14-20`, status completed or late, not
    absent or excused (`trialFactsOf`, `api/finance/subscriptions/trial/student-trial.plan.ts:44-55`).
  - `will_subscribe`: a student `pending_subscription` or with an unpaid package
    (`v_student_list.package_unpaid`), or a lead `trial_booked` or `interested_no_slot`, or the tag.
  - `never_answered`: the newest `thread_summaries` row over all the person's numbers has
    `last_direction = 'outbound'` and `last_message_at` before those `days`. Anyone the first three
    groups took is not here; running families and lost leads are left out by their reasons.
- Members first: the function returns only the people of the source (the group, the picked
  contacts or the tag). Nobody outside it gets a row, so «يُستبعد {m}» counts members left out,
  never the rest of the academy, and `broadcast_recipients` holds members only.
- Left-out reasons for members, first match wins, in this order (`AUDIENCE_REASONS` (new), a
  `z.enum`):
  `no_whatsapp` (no WhatsApp number that is not a child's own), `own_number`, `staff`
  (`profiles.phone_e164` of a staff role on any number), `teacher` (`contacts.teacher_id` or
  `teachers.phone_e164`), `test_person` (`profiles.is_test` or a student's `is_test`),
  `opted_out` (any of the person's identities has `marketing_opt_out_at`), `running_family`
  (lessons left on a package, an open `course_pauses` row, or a lesson `scheduled`/`confirmed`
  ahead; also through a lead's converted family), `lost_lead`, `wrote_recently` (newest
  `last_inbound_at` within `quiet_days`, default 2), `recent_broadcast` (within `gap_days`, default
  7). The feeder adds two batch-only reasons: `already_sent` (another recipient of this broadcast
  whose number now belongs to the same contact was already fed) and `not_allowed_here`
  (`WA_ALLOWED_RECIPIENTS` is set and lacks the number; the API passes that list).
- Three of these need care:
  - `running_family` does not count an `unpaid` package with no lesson used and no lesson ahead.
    `v_subscription_balance.remaining` counts it like a paid one, so without this rule everybody in
    `will_subscribe` with an unpaid package would be left out of their own group.
  - `wrote_recently` in a batch looks back to the earlier of the `quiet_days` start and
    `started_at`, so a person who wrote after the start is left out however long the sending takes.
  - `recent_broadcast` counts only a message of **another** broadcast that went out or may have:
    queued, sent, delivered, read, `uncertain`, or `expired` with `attempts > 0`. Never this
    broadcast's own rows, and never a row that surely failed or was cancelled. Otherwise a retry, a
    resume and the next morning would leave out the very people they put back.
- The send number (choice 7): a guardian's `guardian_phones.is_primary` number with `student_id`
  null; else their oldest number with `student_id` null; a lead's `phone_e164`; else the oldest
  WhatsApp identity that is not a child's own. Never `phones[0]` blindly.
- The audience step edits `days`, `quiet_days` and `gap_days` (whole numbers 1 to 60). Every other
  reason is fixed and listed in the reasons dialog.
- The confirmation names the count and each reason with its count. The start request carries the
  counts the person saw; the server counts again in the same transaction and answers 409
  `audience_changed` with the new counts if **more** people would get it than were confirmed
  (nothing starts). A lower count starts: the review step already says the number may drop.

### 4. Sending: the feeder

- `CrmBroadcastFeedJob` (new), `@BackgroundJob({ name: 'crm-broadcast-feed', kick })`, a
  `TickerJob` every 30 s, kicked by start, resume and retry. It holds no state in memory. Each
  pass: `gate.on('broadcasts')` else return; read the settings (cap, hours, `academy_timezone`)
  and `templateStamp` of each running broadcast's template; then **one** call of
  **`crm_broadcast_feed(p jsonb)` (new)** that serves every due broadcast and returns one summary
  per broadcast (no `await` in a loop, rule 19); then `MessageSender.kick({ lane: 'chat' })` as
  `api/messaging/inbox/send/outbox.ts:62` does (`wakeSender` wakes only the main lane).
- Lock order of every broadcast function that writes (`crm_broadcast_feed`, `_start`, `_state`,
  `_retry`, `_pause_all`, `_test`): (1) `pg_advisory_xact_lock(852, 0)`, one broadcast writer
  academy-wide (851 is the pipelines' lock, `mig/20261230000160_pipeline_manage.sql:69`);
  (2) the broadcast rows `for update`; (3) recipients `for update skip locked`;
  (3b) before an update of its own existing `messages` rows (cancel, reconcile), those rows
  `for update skip locked`, selected by this broadcast's message ids: a skipped row is being
  claimed by the sender and is left for the next pass. The sender's claim locks the row and then
  takes 850 in the statement trigger (`S/sender.repo.ts:99-112`,
  `mig/20261229000620_thread_summary_ticks.sql:107-126`), so waiting on its row while holding 850
  could close a cycle (the hazard `mig/20261229000140_contact_status_follow.sql:20-24` records);
  `skip locked` never waits, and the merge takes no `messages` row;
  (4) `pg_advisory_xact_lock(850, hashtext(phone))` for every phone it will insert or update, in
  `hashtext(phone), phone` order, the order `crm_contacts_merge` and the thread-summary trigger use
  (newest merge body `mig/20261230000170_contact_deals.sql` (phase 5), `mig/20261229000620_thread_summary_ticks.sql:103-126`);
  (5) only then the `messages` insert or update, whose triggers take the same 850 locks again
  (re-entrant) and then the conversation rows. Reason: a broadcast insert on a never-used chat takes
  the phone lock row by row in insert order (`mig/20261229000140_contact_status_follow.sql:40-46`),
  and the BEFORE trigger can upsert identities and conversations; taking all phone locks first in
  hash order is the only order that cannot meet a merge, a pause or the sender the other way round.
- What one feed does, in order, per broadcast in round-robin (the one fed longest ago first, so a
  shared cap is shared fairly): a `scheduled` broadcast whose `send_at` passed becomes `sending` and
  its recipients are inserted from the audience function; the reconcile step (rule 6); the stop
  checks (rule 7); the wait checks (hours, cap, room, gate); then the batch: take the batch's
  phone locks (step 4 of the lock order), resolve each recipient's **live** contact from
  `contact_identities` by the stored `phone_e164` (a merge or relink may have moved it; the message
  always goes to the stored phone), THEN re-check those contacts with
  `crm_broadcast_audience(rules, run, batch)` plus the batch reasons, so an opt-out or a reply that
  commits meanwhile is seen, mark the left-out ones, insert one `messages` row for each of the rest, mark them `queued` with
  `message_id` and `fed_at`, and tell `broadcast.updated` if anything changed. The log gets ids and
  counts only.
- The room: `least(p.room, 5) − (broadcast rows still queued in messages, all broadcasts)`, read
  from a partial index (`messages (id) where status = 'queued' and dedup_key like 'broadcast:%'`,
  new), and never more than what is left of the daily cap. The `least` is inside the SQL, so no
  caller can raise it. Reason: rule 8.
- The row: `direction 'outbound'`, `status 'queued'`, `phone_e164`, `guardian_id`/`lead_id` of the
  contact, `template_key`, `template_params` from `crm_broadcast_fill`, `body` null, `line` from
  `templateStamp` (the API passes it; no stamp = pause `line_off`, never an unstamped row that would
  fill the main lane), `scheduled_for now()`, `expires_at = least(broadcast.expires_at, end of
  today's hours)`, `created_by` null, `dedup_key = 'broadcast:' || broadcast_id || ':' ||
  recipient_id || ':' || try_no`. `created_by` null keeps a waiting chat «pending»; the template is
  never in `AUTOMATIC_KEYS` (rule 1 excludes those keys), so the automatic-messages switch and the
  follow-up stale check never touch it (`S/send-stale.ts:122-150`, `S/sender.due.ts:82-96`).
- Quiet hours (choice 3): two settings, a start and an end hour on the same academy day. The API
  computes `in_hours` and `hours_end` in `academy_timezone` with `wallInstant`
  (`packages/time/src/zone/zoned.ts:45`) and server time. Outside them nothing is fed and
  `wait_reason = 'quiet_hours'`; the next morning it goes on by itself. A row not sent by the end of
  the hours expires untried and goes back to waiting (rule 6).
- Daily cap (choice 2): broadcast `messages` rows created since the start of the academy's day,
  counted from a partial index (`messages (created_at) where dedup_key like 'broadcast:%'`, new)
  under lock (1), so a person fed twice in one day counts twice and two broadcasts never pass the
  cap together. The test message counts too (it is one real marketing send). At the cap
  `wait_reason = 'daily_cap'`; it goes on at the next day's start of hours.
- Offer end (`expires_at`, required, at most 30 days ahead, the end of the chosen day in the
  academy's zone): no row is fed after it; at it the broadcast finishes and its waiting people end
  `stopped` with `offer_ended`. Rows in the queue carry it as `expires_at`, so the sender never
  sends one late.

### 5. Nobody gets the same broadcast twice

| Case | What stops a second message |
|---|---|
| The worker dies anywhere in a feed | one transaction: rows, marks and event commit together or not at all |
| Two workers, or a run overlapping the next worker's first pass | lock (1), then `skip locked`; a recipient moves `waiting → queued` by compare-and-set |
| Resume | resume only changes the state; the feeder takes `waiting` rows only |
| Retry pressed twice | retry moves only `queued` rows whose message is `failed` with a retryable code; the second press finds none (and its expected count fails with 409) |
| Two contacts share a phone | the audience returns one row per phone (first contact by id wins), so preview and start agree; `unique (broadcast_id, phone_e164)` backs it |
| Two contacts merge later | `already_sent` at feed time, by the live `contact_identities` of each number |
| Same contact twice | `unique (broadcast_id, contact_id)` |
| Two broadcasts overlap | groups are exclusive; `recent_broadcast` (7 days); both read under lock (1) |
| The sender itself | `messages.dedup_key` unique; the claim's compare-and-set (`S/sender.repo.ts:99-112`) |
| Staff press retry on a bubble in the chat | refused for every broadcast row: a new refusal `broadcast_row` in `S/retry-refusal/retry-refusal.ts` (`isBroadcastRow(dedup_key)`) and in `RETRY_REFUSALS` (`shared/messaging/chat/message-view/message-retry.schemas.ts:4`). Reason: `MessagesRepo.requeue` resets `attempts` to 0 (`api/messaging/whatsapp/messages/messages.repo.ts:47-58`), which would make an `uncertain` row look untried later. A retry goes through the report only. «أُرسلت يدويًا» and «تسليم» (`markSentManually`, `handOff`, `messages.repo.ts:61-91`) are refused for broadcast rows with the same refusal |

- Rows that end `uncertain`, or `expired` with `attempts > 0`, may have gone out
  (`S/message.worker.ts:58-64`). Their outcome is «ربما أُرسلت»; no bulk action ever touches them.
  With the bubble refusal above, `attempts = 0` on a broadcast row means the provider was never
  called.
- `contact_id` and `message_id` have no foreign key: a merge deletes a contact
  (phase 5's body, `mig/20261230000170_contact_deals.sql:97`), and a cascade or `set null` would make the merge lock
  recipient rows; a deleted message (deletes exist elsewhere, none of broadcast rows) must not fail.
  History keeps the ids; names are read through the phone's live identity; a recipient whose
  message row is gone reads «ربما أُرسلت». So merge and absorb are not changed.

### 6. Reconcile: what the feeder learns from its own rows

At the start of each feed, for each broadcast, only its own rows still queued or newly ended:

- One of its rows carries `wa_payment_hold`: pause `no_balance` (rule 9).
- Its rows still `queued` and not `sending` (at most 5) are re-checked with the batch reasons of
  rule 4: a person who opted out, wrote, bought or merged since the feed is cancelled out of the
  queue and marked `left_out` with that reason. Reason: a fed row can wait for hours (sending
  switched off, a line hold, a busy lane) and would otherwise still go out until `expires_at`.
- One of its rows ended `uncertain`: pause `provider_slow` (rule 8).
- Its rows `failed` `expired` with `attempts = 0`: back to `waiting`, `try_no + 1`.
- Its rows still `queued` whose `expires_at` passed (the sender never read them: template unread,
  phone not on the allow list): cancelled (rule 7), people back to `waiting`.
- Nothing else changes a recipient after `queued`: the outcome is read from the message row.

### 7. Stops, and what happens to the rows in the queue

| Cause | Detected | Broadcast | Its rows still queued in messages |
|---|---|---|---|
| Staff press «إيقاف» | the route | `paused`, `by_staff` | cancelled |
| Empty balance | rule 6 | `paused`, `no_balance` | all cancelled, no probe kept (rule 9) |
| A row ended `uncertain` | rule 6 | `paused`, `provider_slow` | cancelled |
| Template not usable (paused, disabled, missing, not approved, moved off chat) | `crm_broadcast_templates` each feed, or a row failed with 132001/132015/132016 | `paused`, `template_unusable` | cancelled |
| Template text edited | `template_hash` (body, footer, buttons) differs | `paused`, `template_changed` | cancelled |
| Template quality `RED` | `message_templates.quality` | `paused`, `quality_low` | cancelled |
| Account blocked (131031, 368) or spam limit (131048 after its tries) on 3 of its rows | rows | `paused`, `account_limited` | cancelled |
| Chat line not stamped | the API | `paused`, `line_off` | cancelled |
| Section switched off | `PUT /admin/crm/sections/broadcasts` | every `sending` or `scheduled` one `paused`, `section_off` | cancelled |
| Offer end | the feeder | `finished` | expire by themselves |

- **Cancel** = one update, as `ReopenCancelRepo.cancelQueued` (`S/window/manual-send/
  reopen-cancel.repo.ts:45-62`), after the phone locks of rule 4: `status 'failed'`,
  `error_code 'broadcast_stopped'`, `expires_at now()`, where the id is one of this broadcast's
  message ids, `status = 'queued'` and `error_code is distinct from 'sending'`. Returned ids move
  their recipients back to `waiting` with `try_no + 1`. A row marked `sending` is left alone and
  shows «قيد الإرسال الآن». Selection is always by this broadcast's message ids, never by status:
  the held `renewal_due` rows are never read, counted or changed.
- Resume never checks Meta: it only changes the state; the next feed tests the cause again.
- The switch off pauses through one SQL call from the sections service (`C/sections/
  crm-sections.service.ts:34-48`), because a paused broadcast must not restart by itself weeks later.
  It runs BEFORE the setting is written, and the toggle is refused with an error if it fails: that
  service writes the setting and its audit row with nothing tying them together, so a pause after
  a written «off» could fail and leave broadcasts `sending`. The feed checks the status again after
  its `for update`. Turning it on resumes nothing. With the switch off the feeder also returns at once.
- `messaging_enabled` off: rows wait in `messages` (send map §10); the room stays full, so nothing
  more is fed; `wait_reason = 'messaging_off'`.

### 8. How long a staff reply can wait because of a broadcast

- The chat lane reads at most 50 rows a pass, ordered by `scheduled_for` with null first
  (`S/sender.repo.ts:81`; `S/message.sender.ts:24,107`). A staff reply has no `scheduled_for`, so it
  is first in the next pass, and its kick adds exactly one pass after the running one
  (`S/message.sender.ts:66-72`).
- Broadcast rows in `messages` are at most 5 at any moment (rule 4). Usual case: a reply that
  arrives as a pass starts with 5 broadcast rows waits 5 × 1.6 s (one Kapso send, docs/42 §1) = 8 s
  more than without the broadcast. Worst case: the send timeout is 15 s
  (`api/messaging/whatsapp/whatsapp.client.ts:22`) and the lane is held after 3 timeouts in a row
  (`S/hold/line-outages.ts:13,56-62`), and that hold covers every chat row, staff texts included
  (`holds: () => true`, `line-outages.ts:30-37`), for at least 60 s plus a 30 s stagger
  (`S/hold/line-down.ts:13`): 3 × 15 s + 2 × 1.6 s + 90 s ≈ 2.5 minutes, once. A provider that
  times out three times in a row is down for staff replies too, broadcast or not; the broadcast's
  share is the first 48 s. The next feed (at most 30 s later) pauses the broadcast
  (`provider_slow`), so it never repeats. Without the
  room, 1,000 rows would mean about 27 minutes (queue map §2).
- Reminders and login codes use the notifications line, the main lane (`S/drain/lanes.ts:13-16`).
  Broadcast rows are always stamped `chat`, so they never enter that lane. The chat lock is shared
  with main-lane passes that carry unstamped chat templates (`S/drain/lane-locks.ts:1-30`, `S/drain/drain-lanes.ts:16,89-90`); that is
  today's behaviour, and broadcast rows add no unstamped row to it.
- The 30 s feed and 5 rows give at most 600 an hour, above a 500 daily cap.

### 9. The empty balance

- Kapso's 402 becomes Meta's 131042. The first refused template is the probe; the sender then
  holds the chat line **in memory** for 30 min, doubling up to 6 h (`S/hold/line-holds.ts:33-48`),
  and defers every later chat template without calling Meta, writing `wa_payment_hold` on it
  (`S/hold/lane-hold.ts:36-46`). Staff texts still go. The hold ends when any row of the line is
  sent (`lane-hold.ts:76-86`) or when it times out.
- What the feeder does: when one of its own rows carries `wa_payment_hold`, it pauses
  `no_balance` and cancels **all** its queued rows, the held ones included; it keeps no probe. A
  held row was never accepted by Meta (`S/hold/payment-hold.ts:65-83`), so the cancelled people
  safely go back to waiting. The line is still tested by the sender itself: at the end of each
  hold one deferred row goes as its probe (`lane-hold.ts:36-46`), so staff templates go on by
  themselves as soon as the balance returns, even if nobody resumes the broadcast. Reason: a kept
  probe would still carry `wa_payment_hold` after a resume, so the first reconcile would pause
  again at once (the lift moves `next_attempt_at` only, `payment-hold.repo.ts:253-262`; only a send
  clears the code, `S/sender.repo.ts:119`), and a marketing message would leave while the screen
  says «متوقف».
- The bell stays as it is: one push per line per day (`paymentSubject`).
- The owner sees on the list and the report «توقف الإرسال: نفد رصيد رقم الدردشة.», how many did not
  go out, and «متابعة الإرسال».
- After a top-up they press it. Resume from `no_balance` also sets
  **`broadcasts.release_hold` (new, boolean, not null, default false)**. The next feeder pass,
  which runs in the worker where the hold lives, calls the sender's
  `PaymentHolds.lift({ line: 'chat', now })` (`S/hold/payment-holds.ts:50`; add `PaymentHolds` to
  the `exports` of `WhatsappSharedModule` (`api/messaging/whatsapp/shared/whatsapp-shared.module.ts:79-84`,
  it is only a provider today) and import that module, never provide it again: a second instance
  holds an empty map and the lift would do nothing without an error; a test checks that the feeder
  and `MessageWorker` get the same instance; then kick the chat lane; for a number route pass its `HoldPlace`, `S/hold/hold-key.ts:10`) and clears the
  flag in the next SQL call, always lift first: a death between the two only lifts again, and a
  lift with no hold does nothing. In module mode it lifts every number the chat line routes to.
  The lift makes every deferred staff template due at once (`lane-hold.ts:76-86`). Resume also sets
  `probe_after_resume`: until one row of this broadcast fed after `resumed_at` (new column) is
  sent, the room is 1, so a balance that is still empty costs one refused send and pauses again;
  the feed clears the flag when that row is sent.
- Reason: without the lift, the in-memory hold defers the next batch for up to 6 h after the
  top-up, and the broadcast would pause again on its own deferred rows. A flag read by the feeder
  needs no event listener and no cross-process call.

### 10. Failures and bells

- A failed broadcast row rings nobody (choice 4). The sender's per-row calls at
  `S/message.worker.ts:98` (a failure) and `:112` (a timed-out row, pushed itself; not the line
  pause at `:105`) and
  `WebhookStatusService.pushFailed` (`api/messaging/webhook/status/webhook.status.service.ts:71-78`)
  skip rows for which **`isBroadcastRow(dedup_key)` (new, in `shared/messaging/chat/crm/
  broadcasts/`)** is true. `OutboundRow` (`api/messaging/webhook/shared/webhook.types.ts:12-33`) and
  the `outboundByWaId` select (`webhook.repo.ts:88-90`) gain `dedup_key`. `message.worker.ts` has
  149 lines: the build moves code out before adding the check. The line pause bells stay.
- A broadcast that stops by itself rings once: a new push kind `broadcast_stopped` to the people
  `notifyAdmins` reaches, sent by the feeder from the pause its call returned, subject
  `broadcast:<id>:<the pause's instant>`: the pause is a compare-and-set, so one stop rings once. Not for `by_staff`,
  `section_off` (a person did it) or `no_balance` (the line bell rings already). Reason: a large
  group takes days, and a stop nobody hears of loses the offer. `reminder_failed` cannot carry it:
  its words tell the reader to send the message by hand, which would send it twice.
- The report keeps Meta's code: it reads `messages.error_code` and shows it with
  `sendErrorReason` (`cc/core/errors/send-error.ts:8-11`). Before a retry makes a new row, the code
  is copied to `broadcast_recipients.last_error_code`.
- Retry (`POST …/retry`), allowed while `sending`, `paused` or `finished` and the offer has not
  ended: recipients whose message is `failed` with a code in `BROADCAST_RETRY_CODES` (new: 131049,
  and the throttling codes 131048, 130429, 131056, 80007 and 4 once their tries ran out; not
  `http_5xx`, which can follow a send the provider may have taken). They go
  back to `waiting`, `try_no + 1`, and pass the full re-check again (so those who wrote since are
  left out). The confirm says how many, advises to wait a day because of Meta's per-person limit,
  and says when the offer end leaves no time.

### 11. Opt-out (choices 5 and 6)

- Columns on `contact_identities` (new, nullable): `marketing_opt_out_at timestamptz`,
  `marketing_opt_out_source text check in ('person','meta','staff')`, `marketing_opt_out_by uuid`.
  A merge or relink moves identity rows whole, so no merge function changes (templates map §8).
- One writer, **`crm_marketing_opt_out(p_phone, p_source, p_by)` (new)**: takes the phone's 850
  lock, calls `crm_contact_ensure(p_phone)`, sets the three columns where `marketing_opt_out_at` is
  null (the first stop is kept), writes one audit row only when a row changed; safe to run twice.
  One lifter, **`crm_marketing_opt_in(p_contact, p_by, p_lift_person)` (new)**: clears every WhatsApp
  identity of the contact; one whose source is `person` needs `p_lift_person = true` (else 409
  `own_stop`), with its audit row.
- Who writes it, always from the API after the message write has committed (never a trigger on
  `messages`, which would take identity rows before the phone lock and invert the merge's order):
  - A stop word from a lead: as today (`api/messaging/webhook/inbound/webhook.quick-reply.ts:101-111`),
    plus the opt-out.
  - From a family or a teacher: a stop intent is needed first, and then it counts only when the
    whole message, trimmed, is a stop word, or the message replies to a broadcast message
    (`m.replyTo` → `outboundByWaId`, whose `dedup_key` is a broadcast one, same phone). Reason:
    «نريد إيقاف الحلقات أسبوعًا» must not opt a family out (templates map trap 4).
  - Meta's 131050: the sender's failure path and the status webhook call the writer with source
    `meta` after they stored the failure.
  - Staff with `broadcast.send` and `inbox.read`: the «لا ترسل إليهم» dialog (web) or sheet (phone).
- Backfill (own migration, bounded batches, only where null): leads with
  `follow_up_paused_by = 'lead'`, joined to identities by phone; source `person`, `by` null.
- It is read only by the audience function. The sender never reads it, so reminders, reports,
  codes and the reopen template still go (templates map §8).
- The do-not-message families are entered with that dialog before the campaign.

### 12. States, transitions, who, audit

Broadcast `status` (`BROADCAST_STATUSES` (new)): `draft`, `scheduled`, `sending`, `paused`,
`finished`, `cancelled`. `pause_reason` only when paused; `wait_reason` (`quiet_hours`,
`daily_cap`, `messaging_off`, null) only when sending.

| From → to | Who | Audit action |
|---|---|---|
| (none) → draft | staff: new, from the contacts picks, or «تكرار» of any broadcast | `broadcast_created` (with `copy_of`) |
| draft → scheduled / sending | staff, start (with the counts seen) | `broadcast_started` with counts |
| scheduled → draft | staff, «تعديل» | `broadcast_unscheduled` |
| scheduled → sending | feeder at `send_at` (actor null) | `broadcast_sending` with counts |
| sending → paused | staff `by_staff`; feeder or switch for the other reasons | `broadcast_paused` with reason |
| paused → sending | staff, resume | `broadcast_resumed` |
| sending, paused → finished | feeder: nothing waiting and nothing in the queue, or offer end | `broadcast_finished` with counts |
| sending, paused, finished → sending | staff, retry | `broadcast_retry` with count |
| draft, scheduled, sending, paused → cancelled | staff | `broadcast_cancelled` with counts |

Recipient `state` (`RECIPIENT_STATES` (new)): `waiting`, `queued`, `left_out` (with `reason`),
`stopped` (with `reason`: `cancelled`, `offer_ended`). `waiting → queued | left_out | stopped`;
`queued → waiting` only by rule 6, a cancel, or a retry. Audit rows are per broadcast with ids
and counts, never per person, never a phone or a name. Every audit insert is in the same SQL
function as the change (`mig/20261230000120_lead_move.sql:33` pattern). The test message
(`broadcast_test`), tagging (`broadcast_tagged`) and opt-out changes (`marketing_opt_out`,
`marketing_opt_in`) are audited the same way.

The outcome shown per person (`RECIPIENT_OUTCOMES` (new)), computed in SQL from the two rows:
`waiting`, `in_queue`, `sent`, `delivered` (read included; the row says «قُرئت»), `failed` (with
code), `maybe_sent`, `not_sent` (expired untried after the offer end), `left_out` (with reason),
`stopped`.

### 13. Test, copy, tag

- **Test** (`crm_broadcast_test`): one row to the viewer's `profiles.phone_e164`, stamped `chat`,
  `created_by` the viewer, dedup `broadcast:test:<id>:<minute>` (so `isBroadcastRow` keeps it out
  of bells and out of opening chats), filled with the sample person's values shown in the preview (the fallbacks when the viewer has
  no `inbox.read`, so no name reaches their phone), at
  most one a minute, counted in the daily cap. It is optional; the review step and the confirm say
  when none was sent, and the review step says Meta's per-person limit applies to one's own number
  too.
- **Copy** («تكرار», `POST /crm/broadcasts {copy_of}`): a new draft with the same audience rules,
  template, params and days, name «{name} (نسخة)», offer end empty. A campaign of four groups is
  one draft and three copies with another group each.
- **Tag** («وسم الفئة»): adds one tag to every person of the broadcast (`all`) or only those reached
  (`reached`), through each person's live contact under the phone lock; a person whose contact
  vanished meanwhile is skipped and counted. `on conflict do nothing`, so it can run again after a
  retry. One `contact.tag_added` per real add as `crm_contacts_tag` does
  (`mig/20261229000160_contact_writes.sql:46-70`), one audit row.

### 14. Who sees what (choice 10)

- Every route: `@CrmSection('broadcasts')` (404 while off), key `broadcast.send`, base role admin
  (the system admin role or a custom role built on it), checked in Nest and in each SQL wrapper
  through `crm_inbox_scope(p_viewer, null)` (`mig/20261229000150_contact_page.sql:40`) and
  `crm_inbox_holds(role_id, 'broadcast.send')` (`mig/20261227000130_inbox_page.sql:26`). Teacher,
  assistant and sales bases are refused whatever their keys say.
- Names and numbers (recipients page, sample name in the preview, opt-out dialog) also need
  `inbox.read`; without it those routes answer 403 `needs_inbox_read`. Counts only means: the report
  keeps the outcome chips and the counts, and the recipients list becomes one line
  (`countsOnly`); the preview uses the fallback values; «لا ترسل إليهم» and «فتح المحادثة» are
  hidden.
- Tagging also needs `contacts.edit`; a new tag also `tags.manage`. Changing the cap and hours needs
  `settings.write`.
- The audience is read by the job as the system, never through `crm_contacts_visible` (contacts
  map trap 14): a key change of the person who started it must not empty the broadcast.

## Words (Modern Standard Arabic and English)

Group `crm.broadcasts.*` in both i18n files; Western digits; the section name stays «البث». Every
text with a count uses the Arabic forms `one`, `two`, `few`, `other` through `counted`
(`packages/core/src/text/plural.ts`); the table shows the `other` form. A number the person types
(days) is labelled before the field («عدد الأيام»), never followed by a noun that must agree.

| Key | Arabic | English |
|---|---|---|
| title | البث | Broadcasts |
| new / copy | بث جديد / تكرار | New broadcast / Duplicate |
| name / namePlaceholder | اسم البث / مثال: عرض الشتاء، انتهت باقتهم | Broadcast name / e.g. Winter offer, package finished |
| optOuts | لا ترسل إليهم | Do not message |
| optOuts.hint / search / add / addPhone / remove / count | لا يصلهم أي بث. تصلهم الحلقات والتقارير كالمعتاد. / ابحث بالاسم أو الرقم / إضافة / رقم واتساب مع رمز الدولة / السماح بمراسلته / {n} شخصًا | They get no broadcast; lessons and reports still reach them. / Search by name or number / Add / WhatsApp number with country code / Allow messages / {n} people |
| today | اليوم: {sent} من {cap} · الإرسال من {from} إلى {to} بتوقيت {zone} | Today: {sent} of {cap} · sending {from}–{to} {zone} time |
| status.draft / scheduled / sending / paused / finished / cancelled | مسودة / مجدول / قيد الإرسال / متوقف / انتهى / ملغى | Draft / Scheduled / Sending / Stopped / Finished / Cancelled |
| steps | الجمهور · الرسالة · المراجعة والإرسال | Audience · Message · Review and send |
| stepOf | خطوة {n} من {total}: {name} | Step {n} of {total}: {name} |
| group.package_finished | انتهت باقتهم | Package finished |
| group.trial_attended | حضروا حلقة تجريبية | Attended a trial |
| group.will_subscribe | قالوا إنهم سيشتركون | Said they will subscribe |
| group.never_answered | لم يردّوا على رسالتنا منذ {n} يومًا | No answer to our message for {n} days |
| source.contacts / tag | جهات اخترتها ({n}) / من يحمل وسمًا | Contacts you picked ({n}) / People with a tag |
| daysField | عدد الأيام | Number of days |
| result | سيصل إلى {n} شخصًا · ويُستبعد {m} | Will reach {n} people · {m} left out |
| recheck | يُعاد فحص كل شخص قبل كل دفعة، فقد يقل العدد عند الإرسال. | Everyone is checked again before each batch, so the number may drop. |
| reasonsLink | لماذا استُبعدوا؟ | Why were they left out? |
| reason.no_whatsapp | لا رقم واتساب لهم | No WhatsApp number |
| reason.own_number | من أرقام الأكاديمية | An academy number |
| reason.staff | من الموظفين | Staff |
| reason.teacher | معلمون | Teachers |
| reason.test_person | حسابات الاختبار | Test accounts |
| reason.opted_out | طلبوا عدم مراسلتهم | Asked not to be messaged |
| reason.running_family | لهم باقة جارية أو حلقة قادمة أو دورة موقوفة | Running package, coming lesson or paused course |
| reason.lost_lead | عملاء مفقودون | Lost leads |
| reason.wrote_recently | كتبوا إلينا خلال {n} يومًا | Wrote to us in the last {n} days |
| reason.recent_broadcast | وصلهم بث خلال {n} يومًا | Got a broadcast in the last {n} days |
| reason.already_sent | أُرسل إليهم من رقم آخر | Already sent on another number |
| reason.not_allowed_here | غير مسموح بالإرسال إليهم في هذه البيئة | Not allowed in this environment |
| param.label / first_name / offer_end / text / fallback | الاسم في الرسالة / الاسم الأول / تاريخ انتهاء العرض / نص ثابت / وإن لم يوجد | Name in the message / First name / Offer end date / Fixed text / If missing |
| when.now / at | فور التأكيد / في موعد | Right after confirming / At a time |
| offerEnd / offerEndHint | ينتهي العرض في / آخر اليوم بتوقيت {zone}، ولا يُرسل شيء بعده | Offer ends on / End of the day, {zone} time; nothing goes out after it |
| pace | {cap} رسالة في اليوم كحد أقصى لكل البث، من {from} إلى {to} بتوقيت {zone}. ينتهي الإرسال في نحو {days} يومًا. | At most {cap} a day for all broadcasts, {from}–{to} {zone} time. Sending takes about {days} days. |
| test / testSent / testNone / testNoPhone | إرسال رسالة تجربة إلى رقمي / أُرسلت التجربة إلى {phone}. افتح واتساب وتأكد منها. / لم تُرسل رسالة تجربة بعد. تصل التجربة بالأسماء التي في المعاينة، وتُحسب من حد ميتا لرقمك أيضًا. / أضف رقمك في ملفك الشخصي لإرسال تجربة. | Send a test to my number / Test sent to {phone}. Check it in WhatsApp. / No test sent yet. It uses the preview's values and counts toward Meta's limit for your number too. / Add your number to your profile to send a test. |
| send / sendShort (phone) / sendNow | إرسال إلى {n} شخصًا / إرسال إلى {n} / إرسال الآن | Send to {n} people / Send to {n} / Send now |
| confirm | سيُرسل القالب «{template}» إلى {n} شخصًا، ويُستبعد {m}: {reasons}. لا يمكن استرجاع ما يُرسل. | «{template}» goes to {n} people; {m} are left out: {reasons}. Sent messages cannot be recalled. |
| confirmNoTest | لم تُرسل رسالة تجربة. | No test was sent. |
| audienceChanged | تغيّر العدد قبل قليل: {n} بدل {old}. راجع ثم أكّد. | The count changed: {n} instead of {old}. Review and confirm. |
| outcome.* | في الانتظار / في الطابور / أُرسلت / وصلت / قُرئت / فشلت / ربما أُرسلت / لم تُرسل / مستبعد / أُوقف | Waiting / In queue / Sent / Delivered / Read / Failed / May have gone out / Not sent / Left out / Stopped |
| inFlight | قيد الإرسال الآن | Being sent now |
| pause.by_staff | أوقفته أنت أو أحد الزملاء. | Stopped by staff. |
| pause.no_balance | توقف الإرسال: نفد رصيد رقم الدردشة، ولم تخرج الرسالة إلى {n} شخصًا. اشحن الرصيد من لوحة مزوّد واتساب ثم اضغط «متابعة الإرسال»، ولن يتكرر شيء. | Sending stopped: the chat number has no credit and {n} people did not get it. Top up in the WhatsApp provider's dashboard, then press «Resume». Nothing is sent twice. |
| pause.provider_slow | توقف الإرسال: لم يؤكد مزود واتساب رسالة واحدة. تحقق منها في المحادثة ثم تابع. | Stopped: the WhatsApp provider did not confirm one message. Check it in the chat, then resume. |
| pause.template_unusable | توقف الإرسال: القالب لم يعد معتمدًا. | Stopped: the template is no longer approved. |
| pause.template_changed | توقف الإرسال: تغيّر نص القالب. راجعه ثم تابع. | Stopped: the template text changed. Check it, then resume. |
| pause.quality_low | توقف الإرسال: ميتا خفّضت جودة القالب. | Stopped: Meta lowered the template's quality. |
| pause.account_limited | توقف الإرسال: ميتا تقيّد الرقم الآن. | Stopped: Meta is limiting the number. |
| pause.line_off | توقف الإرسال: خط الدردشة غير مضبوط. | Stopped: the chat line is not set up. |
| pause.section_off | أُوقف لأن قسم البث أُطفئ. | Stopped because the section was turned off. |
| wait.quiet_hours / daily_cap / messaging_off | يُستأنف {day} الساعة {time} / بلغ حد اليوم، ويُستأنف غدًا الساعة {time} / الإرسال متوقف من الإعدادات | Resumes {day} at {time} / Daily cap reached, resumes tomorrow at {time} / Sending is off in settings |
| actions | إيقاف / متابعة الإرسال / إعادة المحاولة للفاشلة ({n}) / وسم الفئة / تكرار / إلغاء البث / فتح المحادثة | Stop / Resume / Retry failed ({n}) / Tag the group / Duplicate / Cancel broadcast / Open chat |
| retryable | فشلت {n}، منها {m} يمكن إعادة المحاولة لها. يُفضّل الانتظار يومًا لأن ميتا تحدّ رسائل التسويق لكل شخص. | {n} failed; {m} can be retried. Waiting a day helps: Meta limits marketing per person. |
| retryConfirm / retryLate | ستُعاد المحاولة لـ{n} شخصًا لم تصلهم الرسالة. يُفضّل الانتظار يومًا لأن ميتا تحدّ رسائل التسويق لكل شخص. / ينتهي العرض قبل أن يُستأنف الإرسال، فلا فائدة من إعادة المحاولة. | Retry {n} people who did not get it. Waiting a day helps: Meta limits marketing per person. / The offer ends before sending can resume, so a retry would not go out. |
| tagDialog | وسم: كل من في البث عدا المستبعدين ({n}) / من وصلتهم فقط ({m}) | Tag: everyone in the broadcast but those left out ({n}) / only those reached ({m}) |
| tag.pick / create / done | اختر وسمًا / وسم جديد باسم «{name}» / وُسم {added}، وتُرك {skipped} لأن جهتهم لم تعد موجودة | Pick a tag / New tag «{name}» / Tagged {added}; {skipped} skipped, their contact is gone |
| maybeSentNote | قد تكون خرجت، فلا تُعاد تلقائيًا. افتح المحادثة للتأكد. | It may have gone out, so it is never retried. Open the chat to check. |
| err.131049 (reused `messages.errors`) | بلغ هذا الشخص حدّ ميتا لرسائل التسويق. أعد المحاولة بعد يوم. | This person reached Meta's marketing limit. Retry after a day. |
| liftOwn | هذا الشخص طلب بنفسه عدم مراسلته. هل تريد السماح بمراسلته مرة أخرى؟ | This person asked not to be messaged. Allow messages again? |
| empty.list / tab / filter / optOuts / tags | لا بث بعد. / لا بث في هذا التبويب. / لا أحد بهذه النتيجة. / لا أحد بهذا الاسم أو الرقم. / لا وسوم بعد. | No broadcasts yet. / Nothing in this tab. / Nobody with this result. / Nobody with this name or number. / No tags yet. |
| empty.templates | لا قالب تسويقي معتمد على خط الدردشة. اكتب قالبًا من «القوالب» أو اضغط «مزامنة». | No approved marketing template on the chat line. Write one in «Templates» or press «Sync». |
| err.empty_audience | لا أحد في هذا الجمهور بعد الاستبعاد. | Nobody is left after the exclusions. |
| err.offer_past | تاريخ انتهاء العرض مضى. اختر تاريخًا لاحقًا. | The offer end has passed. Pick a later date. |
| err.template_unusable | لم يعد القالب معتمدًا. اختر قالبًا آخر. | The template is no longer approved. Pick another. |
| err.test_too_soon | أُرسلت تجربة قبل أقل من دقيقة. | A test went out less than a minute ago. |
| err.stale / not_draft / state_changed / retry_changed | غيّر أحد الزملاء هذا البث قبل قليل، فأُعيد تحميله. | A colleague changed this broadcast; it was reloaded. |
| err.needs_inbox_read / countsOnly | تحتاج صلاحية «قراءة المحادثات» لرؤية الأسماء والأرقام. | You need «Read chats» to see names and numbers. |
| err.no_tag_right | تحتاج صلاحية «تعديل جهات الاتصال» لإضافة وسم. | You need «Edit contacts» to add a tag. |
| err.body_too_long | الرسالة مع الأسماء أطول من 1024 حرفًا. قصّر النص الثابت. | With the names the message exceeds 1024 characters. Shorten the fixed text. |
| pending.* | جارٍ الحفظ… / جارٍ إرسال التجربة… / جارٍ البدء… / جارٍ الإيقاف… / جارٍ الاستئناف… / جارٍ إعادة المحاولة… / جارٍ الوسم… / جارٍ الإلغاء… / جارٍ النسخ… | Saving… / Sending the test… / Starting… / Stopping… / Resuming… / Retrying… / Tagging… / Cancelling… / Duplicating… |
| offerEndUnset | [تاريخ انتهاء العرض، يُختار في المراجعة] | [offer end, chosen in the review] |
| outcome.chip.left_out / all | مستبعدون / الكل | Left out / All |
| loadFailed / actionFailed | تعذّر تحميل البث. / تعذّر تنفيذ الإجراء. تحقق من الاتصال وحاول مرة أخرى. | Could not load the broadcast. / The action failed. Check the connection and try again. |
| push.broadcast_stopped | توقف البث «{name}» / {reason} افتح البث للمتابعة. | Broadcast «{name}» stopped / {reason} Open it to resume. |
| noAccess | لا تملك صلاحية «إرسال البث». | You do not have «Send broadcasts». |

The sections page's existing `crmSections.rows.broadcasts.extra` («حد يومي: 500 رسالة»,
`packages/shared/i18n/ar.json:11525-11529`) gets a `{n}` placeholder filled from the setting; its web
test (`apps/staff-web/src/features/platform/settings/pages/CrmSectionsPage/tests/
CrmSectionsPage.test.tsx:32`) changes with it.

## Data (migrations `20261231000100`–`199`, expand only)

Each file: what and why, `Idempotent.`, `MANUAL ROLLBACK`, `set local lock_timeout = '5s'`,
`revoke all` on every function from `public, anon, authenticated`, `grant execute` to
`service_role`, empty `search_path` on every definer, warnings with codes only (no phone).

- `…100_broadcast_tables.sql`: `broadcasts (id uuid pk, name text 1–80, status text check,
  pause_reason text, wait_reason text, template_key text not null, template_hash text,
  params jsonb not null default '{}', audience jsonb, copy_of uuid, send_at, expires_at, tested_at,
  last_fed_at, release_hold boolean not null default false (rule 9), probe_after_resume boolean
  not null default false, resumed_at, created_by, started_by,
  started_at, finished_at, created_at, updated_at)` with checks: `pause_reason` iff paused; a
  non-draft has `audience`, `expires_at` and `template_hash`. No foreign key on `template_key`.
  `broadcast_recipients (id, broadcast_id → broadcasts on delete cascade, contact_id uuid,
  message_id uuid (both without FK, rule 5), phone_e164 check E.164, group_key text, state text
  check, reason text, try_no int default 0, last_error_code text, fed_at, created_at)`,
  `unique (broadcast_id, contact_id)`, `unique (broadcast_id, phone_e164)`, check `reason` iff
  `left_out`/`stopped`, `message_id` not null iff `queued`. Indexes: recipients
  `(broadcast_id, state, id)`, `(message_id)`; broadcasts `(status, send_at)`,
  `(created_at desc, id desc)`. RLS on, no policy, revoke all from `anon` and `authenticated`, as
  `domain_events` (`mig/20261123000100_domain_events_outbox.sql:40-41`).
- `…105_broadcast_message_indexes.sql`: on `messages`, `(id) where status = 'queued' and dedup_key
  like 'broadcast:%'` and `(created_at) where dedup_key like 'broadcast:%'`, and `(phone_e164,
  created_at desc) where dedup_key like 'broadcast:%'` for `recent_broadcast`. A plain `create index`
  holds writes on `messages` while it builds: deploy outside lesson hours and measure the build on a
  copy first (they match no rows today).
- `…110_contact_opt_out.sql`: the three identity columns (nullable, no default), the check,
  `crm_marketing_opt_out`, `crm_marketing_opt_in`.
- `…120_opt_out_backfill.sql`: the backfill, batches of 500, only where null; changes nothing else.
- `…130_broadcast_audience.sql`: `crm_broadcast_audience`, `crm_broadcast_templates`,
  `crm_broadcast_fill`, and the viewer wrapper `crm_broadcast_preview(p_viewer, p_id)` (counts
  by reason, one sample name only with `inbox.read`).
- `…140_broadcast_writes.sql`: `crm_broadcast_start(p_id, p_viewer, p_expected jsonb)`,
  `crm_broadcast_state(p_id, p_viewer, p_from, p_to)` (pause, resume, cancel, unschedule; cancels the
  queued rows), `crm_broadcast_retry(p_id, p_viewer, p_expected int)`,
  `crm_broadcasts_pause_all(p_reason, p_actor)`, `crm_broadcast_test(p_id, p_viewer)`,
  `crm_broadcast_copy(p_id, p_viewer)`, each with its audit row, all in the lock order of rule 4.
- `…150_broadcast_feed.sql`: `crm_broadcast_feed(p jsonb)` (`p`: room, daily cap, day start, in
  hours, hours end, the line per broadcast, excluded template keys, allowed phones or null).
- `…160_broadcast_report.sql`: `crm_broadcast_counts(p_viewer, p_ids uuid[])` (outcome counts for
  the list and the report head, plus today's count), `crm_broadcast_recipients(p_viewer, p_id,
  p_outcome, p_cursor, p_limit)` (keyset on `id`, names and phones only with `inbox.read`).
- `…170_broadcast_inbox_quiet.sql`: `crm_inbox_status_follow()` from its newest body
  (`mig/20261229000140_contact_status_follow.sql`), with one change: a broadcast row
  (`dedup_key like 'broadcast:%'`) never opens a closed chat. Reason: 1,000 chats would flood
  «مفتوحة» and hide people who wait (contacts map trap 18). A reply still makes the chat «pending»
  as today.
- `…180_broadcast_tag.sql`: `crm_broadcast_tag(p_id, p_viewer, p_tag, p_who)` (rule 13).
- `…190_broadcast_push_kind.sql`: `alter type public.push_kind add value if not exists
  'broadcast_stopped'`, alone in its file as `mig/20261227000100_inbox_tables.sql:35` shows the form;
  the other places a push kind lives in are listed in the platform map §11.

Rollback note (every file): drop the new functions, then the indexes, then the tables, and restore
`crm_inbox_status_follow` from `mig/20261229000140_contact_status_follow.sql`; the identity columns stay (expand only) and are harmless when
unread. Run after the code rollback.

`packages/db/src/types.ts` is edited by hand with the migrations, as earlier phases did.

**Reads of rows that are not a broadcast's own.** The feeder and every broadcast function read and
write only their own `messages` ids. Three places look wider, by design and read-only or
broadcast-only: the inbox status trigger (`…170`, it already runs on every message and only skips
broadcast rows), the three partial indexes (they hold broadcast rows only), and the opt-out writer
(it writes identities, never messages).

## API

Module `C/broadcasts/` (new), its own Nest modules per folder (`list/ draft/ run/ report/
opt-outs/ feed/ store/ access/ tests/`), class decorator `applyDecorators(ApiBearerAuth(),
CrmSection('broadcasts'), Controller())`. Repos in `store/` only. Contracts in
`shared/messaging/chat/crm/broadcasts/` (new): `broadcasts.routes.ts`, `*.schemas.ts`,
`is-broadcast-row.ts`, exported from `shared/messaging/chat/crm/index.ts`.

| Route | Answer |
|---|---|
| `GET /crm/broadcasts?status=&cursor=` | page of 25: name, status, reasons, template, counts, `server_now`, today's count, cap, hours, zone |
| `POST /crm/broadcasts` `{contact_ids? \| copy_of?}` | 201 `{id}`, a draft |
| `GET /crm/broadcasts/:id` | the broadcast, its counts, `server_now`, cap, hours, `academy_timezone` |
| `PATCH /crm/broadcasts/:id` `{updated_at, …}` | draft only; 409 `not_draft` or `stale` |
| `GET /crm/broadcasts/:id/preview` | counts by reason, sample name (with `inbox.read`), filled body |
| `GET /crm/broadcasts/templates` | usable templates (rule 1); no `messages.read` needed |
| `POST /crm/broadcasts/:id/test` | 202; 409 `no_phone`, 429 `test_too_soon` |
| `POST /crm/broadcasts/:id/start` `{expected, send_at?}` | 202; 409 `audience_changed` with counts, `empty_audience`, `template_unusable`, `offer_past` |
| `POST /crm/broadcasts/:id/state` `{from, to}` | 200; 409 `state_changed` with the current state |
| `POST /crm/broadcasts/:id/retry` `{expected}` | 202; 409 `retry_changed`, `offer_past` |
| `POST /crm/broadcasts/:id/tag` `{tag_id \| name, who}` | 200 `{added, skipped}`; 403 `no_tag_right` |
| `GET /crm/broadcasts/:id/recipients?outcome=&cursor=` | page of 25; 403 `needs_inbox_read` |
| `GET /crm/broadcasts/opt-outs?q=&cursor=`, `PUT /crm/broadcasts/opt-outs/:contactId` `{opted_out, lift_person?}` | 403 `needs_inbox_read`; 409 `own_stop` |
| `POST /crm/broadcasts/opt-outs` `{phone_e164}` (a number that may not be a contact yet) | 200 `{contact_id}`; 403 `needs_inbox_read`; 400 when not E.164 |
| `PUT /admin/crm/sections/broadcasts/settings` `{daily_cap, start_hour, end_hour}` (in `C/sections/`, never under `CrmSection('broadcasts')`, so it answers while the section is off) | `settings.write`; 400 when start ≥ end; audited; the owned keys refuse `PATCH /settings` |

- Every list answer carries `server_now`. Every write is a single SQL call with its audit row
  (the settings write uses the settings service and its audit, as `PUT /admin/crm/sections`).
- `crmSectionsView` returns the cap, for the sections page.
- `access-before.json`: one line per handler (admin). `owned-routes.json`: none (admin only). Both
  snapshots. Slow routes (`start`, `retry`, `tag`) in `cc/core/http/timeouts.ts`.

## Job

`C/broadcasts/feed/` (new): `crm-broadcast-feed.job.ts` (the ticker, 30 s, first run after 30 s),
`feed.repo.ts`, the pure `feedInput` (hours, day start, room, cap from settings and server time) in
`shared/messaging/chat/crm/broadcasts/feed-input.ts`, so the shared Stryker config mutates it,
the ticker with `// poll: no event says «a row was sent» or «the hours began»` (rule 20),
and the hold lift of rule 9. A pass is one short SQL call, never a loop that waits
for the whole broadcast (shutdown waits 20 s, `apps/api/src/common/jobs/shutdown/stop-within.ts:4`).
The log holds ids, counts and reasons, never a phone.

## Events and live

- Kind `broadcast.updated { broadcast_id }` (new) in
  `shared/schemas/events/events.schemas.ts`, `apps/api/src/common/infra/domain-events/
  event-handlers.ts`, the ordered list in `events.lesson-flow.test.ts`, and a new
  `events.broadcasts.test.ts`, all in Task 2, because the SQL of Task 2 already tells it. Told by
  SQL with `enqueue_domain_event` and `realtime.send` under the existing name `crm_inbox_changed`,
  at most once per state change and once per feed that changed rows; never per person.
- `cc/messaging/templates/crm/broadcasts/crm-broadcasts-live.ts` (new) maps it to the broadcast's
  keys, called from `cc/messaging/templates/crm/inbox/glue/crm-inbox-refresh.ts`, and the section's
  root key joins its «joined again» branch. Delivery statuses have no event: the report reads fresh
  on open and on focus (`refetchOnMount: 'always'`). A viewer without `inbox.read` has no live
  channel and refreshes on focus.

## Web

- Route files: `web/routes/admin/broadcasts/index.tsx` (list) and `…/$id.tsx`, each mapping its URL
  to one page; `BroadcastPage/` decides wizard (draft) or report (started). Plus `routeTree.gen.ts`.
- Feature `web/features/messaging/broadcasts/` (new; takes the last free folder slot there):
  `./api/use-broadcasts-on.ts`, `./api/nav-can.ts` (inside the feature), `BroadcastsOff/`, `BroadcastsPage/`, `BroadcastPage/`,
  `BroadcastWizard/` (`AudienceStep/`, `MessageStep/`, `ReviewStep/`), `BroadcastReport/`,
  `OptOutsDialog/`, `TagDialog/`, `ParamRow/`. The step bar: booking's `WizardSteps`
  (`web/features/teaching/booking/WizardSteps.tsx`) moves to `WK/layout/wizard-steps/WizardSteps/`
  (new; `web-kit/src` has no free folder, `components/ui/layout` has room) with labels as props,
  test and showcase first; booking and the contacts import (`ImportSteps`) use it, so no third copy.
- Layout (boards `BroadcastList`, `BroadcastAudience`, `Broadcast` (message), `BroadcastReview`,
  `BroadcastConfirm`, `BroadcastReport`):
  - List: title row «البث» + «لا ترسل إليهم» + «بث جديد»; control row: status tabs (الكل، قيد
    الإرسال، متوقفة، مجدول، مسودات، منتهية) and the one
    «اليوم» line; one `DataTable` (`stacked` under 768 px). A row's ⋯ holds «تكرار», «إيقاف» or
    «متابعة الإرسال», «إلغاء البث».
  - Wizard: title row (back, the name as an inline field, 1–80 characters, editable while a draft;
    a copy starts as «{name} (نسخة)» with the field focused, so four groups get four names); the
    step bar is the control row; one step; `StickyBar` with
    «حفظ والخروج» and next. Three steps: the time is chosen in the review step.
  - Audience: source cards (the whole card is the hit area, never only its radio), the three day
    fields, one result line and «لماذا استُبعدوا؟» opening a
    `Dialog` with the reasons (a short list, not a table).
  - Message: as the approved board, minus its side numbers and its line picker (chat only). Its four
    step pills, its `renewal_due` card and «خدمي» on `welcome_greeting` are samples: the list comes
    from rule 1, there are three steps, and the owner sees the template's Arabic name, never its key.
  - Message: until the offer end is chosen, the preview shows `offerEndUnset` where `offer_end`
    goes.
  - Review: summary rows (each «تعديل» a 44 px target), the bubble, «متى» («في موعد» = `Input
    type="date"` + an hour `Select` with `ClockOptions`, as `MoveFields` in
    `web/features/teaching/teacher-students/file/LessonPanel/MoveDialog/`), «ينتهي العرض في», the pace line (computed from the
    people still waiting in every running broadcast), the test button, and the one filled button
    «إرسال إلى {n} شخصًا» that opens the confirm `Dialog` (board `BroadcastConfirm`).
  - Report: title row (back, name, status chip, «إجراءات» menu); control row = one row of outcome
    filter chips, each with its glyph and count (`StackedBar`'s own legend; the bar itself is drawn
    in the list rows only); a stop shows one `FormAlert` (`WK/form/FormAlert`) under it with its
    action; one recipients `DataTable`, 25 a page by keyset, each row with «فتح المحادثة»
    (icon button with its label as `aria-label` and tooltip). With the failed filter on, one line
    under the table: `retryable` and «إعادة المحاولة للفاشلة ({m})». Chip order on web and phone:
    الكل (everyone but those left out, the number the list shows), وصلت (read included), أُرسلت،
    في الانتظار، فشلت، ربما أُرسلت، مستبعدون; a chip with 0 is hidden.
  - «لا ترسل إليهم» (`OptOutsDialog`, phone `Sheet`): `optOuts.hint`, a search, the list with
    «السماح بمراسلته» per row, and «إضافة» by a contact found in the search or by a typed E.164
    number (`crm_marketing_opt_out` ensures the contact). Needs `inbox.read`.
- States: off (`BroadcastsOff`, no request), no key (the existing no-access page of the admin
  tree), loading (`QueryState` skeleton per page and per step), error with retry, every empty of
  «Words», counts only, every pending label, every 409 with its words.
- Nav: «البث» after «مسار المبيعات» in the admin group, icon `send` unless a megaphone is added to
  `WK/display/icon.tsx`; `ADMIN_PAGES` row last; `SectionShells` wraps `navCan`, and both its tests
  mock the feature; the link counts in `AdminNav/tests/AdminNav.test.tsx:48` and
  `AdminNav/tests/permissions.test.tsx:30` rise by one; `NEVER_LANDING`
  (`web/features/people/auth/admin-access.ts:61`, phase 5, a list of the two pipeline paths) gets
  `/admin/broadcasts` as its third entry, with its test.
- Contacts page: a «إرسال بث» action at the end of the bulk bar (`contacts/list/ContactsPage/
  BulkBar/`, the board's place), admin tree only, section on and `broadcast.send`; it is not a
  `BULK_ACTIONS` kind: it creates a draft from the picks and opens it. The two tests that pin «no
  broadcast» (`contacts/list/ContactsPage/tests/keys.test.tsx:33,43`) change as a new behaviour.
- The sections page fills the row's extra text from the cap, and its «إعداد خاص» cell edits the cap
  and the hours through the settings route (`settings.write`).

## Phone

- Routes `apps/staff-mobile/app/(tabs)/more/broadcasts/{index,[id]}.tsx`; code
  `phone/inbox/leads/crm/broadcasts/` (new folder: that folder has 8 folders and 11 files);
  `useBroadcastsAccess()` modelled on `use-contacts-access.ts`; a row in «المزيد» under contacts,
  admin tree only: `phone/more/sections/BroadcastsMoreRow/` (new) with `broadcasts-row-shown.ts` and
  its test, added in `phone/more/screens/MoreScreen/use-more-screen.ts` and `MoreScreen.tsx`.
- The whole flow (choice 10), fewer choices per screen (boards `BroadcastPhone*`):
  - List: header «البث» with «بث جديد» and ⋯ («لا ترسل إليهم» in a `Sheet`), one chip row
    (status), one `LazyList` of cards with one line of counts (no bar).
  - Audience: subtitle «خطوة 1 من 3: الجمهور», the source as a radio list, the three day fields
    behind «تعديل الشروط» (a `Sheet`), the result line, reasons in a `Sheet`, a bottom `ButtonRow`.
  - Message: the template radio list (Arabic names), one row per variable with its source and
    fallback, the preview (board `BroadcastPhoneMessage`).
  - Review: the summary, the bubble, the time (now, or day chips + hour steppers from
    `phone/meetings/create/ScheduleFields.tsx` with the academy's zone), the offer end, the test
    button, the send button and its confirm `Sheet` (board `BroadcastPhoneConfirm`).
  - Report: header with name and status, one stop `Notice` (`MK/feedback/Notice`) with its action,
    one row of outcome chips with glyphs that filters, one `LazyList` of people; actions in a
    `MenuSheet`.
- States: off and no key show `OffScreen` (`phone/inbox/leads/crm/contacts/parts/OffScreen`) and
  make no request; loading draws `SkeletonCard`s by hand (`LazyList` has none); error with retry;
  every empty and pending of «Words»; counts only.

## Settings

- `crm_broadcast_daily_cap` (new): `int`, default 500, 1 to 10,000, owned by `crm_sections`, not
  public (the API returns it).
- `crm_broadcast_start_hour` and `crm_broadcast_end_hour` (new): `int`, defaults 10 and 21, 0 to 23
  and 1 to 24, owned by `crm_sections`; the write route checks start < end. Two settings because
  `int_list` has a fixed minimum of one item and no fixed length
  (`packages/settings/src/validation/schema/schema.ts:28-33`).
- Value group: `OWNED_VALUE_GROUPS.crm` holds 8 keys once phase 5 adds `crm_pipeline_source`, and
  `packages/settings/src/value-groups/tests/value-groups.test.ts:20-24` allows no group over 8. The
  three settings go in a new owned group `crm_broadcasts` (new), with its words and its layout row.
- All read by the API only (no SQL reader, so the seed pin lists stay as they are). The settings
  checklist of the platform map §11 applies (ownership, value groups and their count test, layout,
  exports test, hub search test, contracts snapshot, i18n).

## Tests

- **SQL** (`e2e/tests/messaging/crm-broadcast*.sql.spec.ts`, under `developOnly` in
  `e2e/areas.json`, desktop project only):
  - audience: each group and each reason with one built person; first reason wins; groups are
    exclusive; a child's number never chosen; a malformed rule raises 22023; preview count = start
    count = rows.
  - put back and sent again: in a `never_answered` broadcast, a person whose message failed with
    131049, one cancelled by a stop and one expired at the end of the hours are each sent on the
    retry, the resume and the next morning, and none is left out as `recent_broadcast`; one who
    wrote after the start is left out even after `quiet_days`; an unpaid, unused package stays in
    `will_subscribe`, and with a lesson ahead it does not; more people than confirmed is refused,
    fewer starts; the counts are the same at 00:01 and 23:59 of one academy day.
  - feed: two sessions feed at once (`e2e/support/messaging/crm-contacts/race.ts`) → each person
    once; a session killed mid feed (`pg_terminate_backend`) leaves nothing half done; resume; retry
    twice; two contacts merged after the start, and a merge running beside a feed (no 40P01); a pause
    beside a feed; two broadcasts sharing people and sharing the cap fairly; the hours; the offer end;
    a reply, an opt-out, a purchase and a merge between the preview and the feed; never more than 5
    rows in `messages`, even with `p.room` 50; held `renewal_due` rows (`queueRenewal`) untouched by
    every function.
  - stops: `wa_payment_hold` on one of 1,000 at person 300 → paused, every queued row of it cancelled, people
    back to waiting, the resume does not pause again on an old hold code, the room is 1 until a row
    fed after the resume is sent, nobody twice; a row `sending` is not cancelled; a sender claim
    beside a cancel or a reconcile (no 40P01); an opt-out, a reply and a merge after the feed
    cancel the queued row; a merge after the start re-checks the phone's live contact; an `uncertain` row pauses; template paused, edited, quality red; queued rows past
    `expires_at` cancelled.
  - opt-out: stop as the whole message, inside a sentence, as a reply to a broadcast with and without
    a stop intent; 131050 from both paths; backfill touches only nulls; lift needs the flag; audit
    rows in the same transaction.
  - the inbox trigger: a broadcast row leaves a closed chat closed; a reply makes it pending.
  - plans: EXPLAIN of the audience, the feed, the room and cap counts and the report over 5,000 people
    (`e2e/support/messaging/crm-contacts/load.ts`), bound 2 s, index scans on the new indexes; RLS
    catalogue (no new definer callable by a token).
  - migration text tests with `describeMigrationRules([...])`.
- **API http** (fakes): every route 404 while off and no repo call; the switch matrix with the
  contacts and inbox switches; each base role and key (admin, custom admin-based with and without
  the key and `inbox.read`, sales, teacher, assistant); the 409s; the job skips while off, logs no
  phone, survives a failing pass; `isBroadcastRow` keeps the per-row bell and the webhook bell silent
  and leaves the pause bells; the bubble retry refusal; the sections service pauses on off; the
  feeder lifts the hold once after a resume from `no_balance`, and never otherwise.
- **Pure** (shared, Stryker): the schemas, `feed-input` (hours, the academy's day start in UTC, room,
  cap), `isBroadcastRow`, the outcome map, the whole-message stop rule, the retry codes.
- **Browser** (`e2e/tests/messaging/crm-broadcasts.spec.ts`, `…-layout.spec.ts`): a campaign end to
  end on web (draft, audience, message, review, test, send, report, retry, tag, copy); the empty
  balance (stop shown, resume sends the rest once); the wizard and report at 1280 and 390 px in
  Arabic and English with a 60-character name (`probeCuts`, phase 5's
  `e2e/support/sales/crm-pipeline/layout.ts`); one scroll area per page; the off page; a viewer
  without `inbox.read` sees counts only. Pictures to `e2e/screenshots/crm-broadcasts/`.
- **wa-stub:** a sticky «no credits» mode for the Kapso send path, `POST /__stub/credits
  {empty: boolean}` (new file `tools/wa-stub/src/providers/kapso-credits.ts`, since `control.ts`
  has 134 lines), answering Kapso's 402 `insufficient_credits` to every send until reset, plus
  `e2e/support/messaging/kapso.ts` taking the line to switch (today it flips notifications only).
  Without it, `stubFail({ to, code: 131042 })` plays one held row.
- **Phone** (jest-expo, fake backend `phone/test/backend/`): each screen's states, the row rule,
  the confirm sheet, the stop notice, counts only, 44 px targets.

## Review focus

1. No path sends one broadcast twice to a person: a death at each step, two workers, resume, retry
   twice, a bubble retry, a merge, two overlapping broadcasts.
2. No `uncertain` or tried `expired` row is ever put back by any action.
3. Whoever a retry, a resume or a new morning puts back is really sent: no reason counts the
   broadcast's own rows against the person.
4. No function reads or writes a `messages` row that is not one of a broadcast's own ids (the three
   exceptions of «Data» aside); the held `renewal_due` rows stay exactly as they are.
5. At most 5 broadcast rows in `messages`; every one stamped `chat`, with `scheduled_for` and
   `expires_at`; every writer in the lock order of rule 4.
6. An unreadable audience is refused, never «everyone»; preview, start and feed counts agree.
7. The opt-out stops only broadcasts; a family's sentence with «إيقاف» inside does not opt out.
8. Off = 404, no read, no feed; on again resumes nothing by itself; a resume after a top-up sends at
   once.
9. A viewer without `inbox.read` never gets a name or a number.

---

### Task 1: Plan (this file) and the boards

- [x] Commit `docs(repo): plan phase 6 of the crm broadcasts`.

### Task 2: DB and the event kind (expand only)

**Files:** `mig/20261231000100…190_*.sql` as listed; `packages/db/src/types.ts`; text tests in
`C/broadcasts/tests/`; the event
kind in its four places; the push kind `broadcast_stopped` in every place the platform map §11
lists for a new kind (web and phone open the broadcast from it).

- [ ] Failing text tests, then failing SQL specs (Tests, SQL), red; write; green. Each SQL spec
  goes into `developOnly` of `e2e/areas.json` in this task (`tools/scripts/ci-checks/e2e-areas/
  guard.mjs:28` fails a spec in no area); browser specs get their area in Task 9.
- [ ] Ends tested: every SQL spec green in a hand-started full CI run. Commit
  `feat(db): add broadcasts, recipients, the audience and the feeder`.

### Task 3: Shared contracts and words

**Files:** `shared/messaging/chat/crm/broadcasts/*` (routes, schemas, the `z.enum`s, the outcome
map, `is-broadcast-row.ts`, `feed-input.ts`, the whole-message stop rule `stop-word.ts` and
`BROADCAST_RETRY_CODES` in `retry-codes.ts`, all three in the Stryker list), `crm/index.ts`, `broadcast_row` in `RETRY_REFUSALS` together with its schema
(`retry-refusal.schemas.ts:8`), its words `messages.retryRefusal.broadcast_row` in both i18n files
and its entry in `cc/messaging/inbox/message-status/retry-refusal-text.ts` (an exhaustive record:
the client-core typecheck fails without it), builders
`shared/testing/messaging/crm-broadcasts/` (`aBroadcast()`, `aRecipient()`) and
`testing/messaging/index.ts`, the Stryker list, i18n.

- [ ] Failing tests: schemas refuse extra keys and an empty audience; every reason, state, outcome
  and error has words in both files, with all four count forms. Commit
  `feat(shared): add the broadcast contracts`.

### Task 4: Settings

**Files:** `packages/settings/src/domains/crm/`, `packages/settings/src/domains/index.ts`, the
layout and its `layout.test.ts`, and the rest of the checklist of the platform map §11.

- [ ] Failing tests: defaults, bounds, owned and grouped. Commit
  `feat(settings): add the broadcast daily cap and hours`.

### Task 5: API and job

**Files:** `C/broadcasts/**`, `numbers/index.ts`; `CrmBroadcastsModule` joins the `imports` of an
existing numbers module, never `app.module.ts` (150 lines on phase 5; a longer import line would
wrap past the cap); `PaymentHolds` and `type HoldPlace` exported from
`api/messaging/whatsapp/index.ts` (rule 13) and `PaymentHolds` from `WhatsappSharedModule`;
`S/message.worker.ts:98,112` and `webhook.status.service.ts` (bells); the refusals of
`markSentManually` and `handOff` for broadcast rows (`messages.repo.ts:61-91`); `webhook.types.ts` and
`webhook.repo.ts` (`dedup_key`), `S/retry-refusal/retry-refusal.ts`, `webhook.quick-reply.ts` and
the 131050 paths (opt-out), the sections service and view, both snapshots, `access-before.json`.

- [ ] Failing tests (Tests, API http and pure), red; write; green; Stryker on the pure files.
  Commit `feat(api/broadcasts): add broadcasts, the feeder and the opt-out`.

### Task 6: Client core

**Files:** `cc/messaging/templates/crm/broadcasts/` (keys, query options with a 30 s `staleTime`,
mutations, errors, live map), barrels, glue, timeouts.

- [ ] Failing tests: keys; the live map; a malformed payload refreshes nothing; error map per
  code. Commit `feat(client-core): add the broadcast reads and writes`.

### Task 7: Web

**Files:** as in «Web»; the web-kit step bar with its showcase; nav, access, `NEVER_LANDING`, shell
tests, link counts, the contacts bulk bar, the sections row.

- [ ] Failing tests: off (no request, no landing), no key, loading, error, empty list and tab, empty
  templates, each step's states, the 409s, the confirm, the report per outcome and stop reason,
  counts only, the opt-out and tag dialogs, copy, 44 px targets, RTL, LTR and dark. Design review on
  every new screen. Commit `feat(staff-web): add broadcasts`.

### Task 8: Phone

- [ ] Failing tests: the row, each screen's states, the confirm sheet, the stop notice, the opt-out
  sheet, counts only, 44 px targets. Design review. Commit `feat(staff-mobile): add broadcasts`.

### Task 9: Ship

- [ ] wa-stub credits mode and its test; browser specs; `e2e/areas.json`; scroll-areas spec for
  `/admin/broadcasts` and a report; pictures at 1280 and 390 px; docs/77 §8 «Broadcasts» updated to
  this plan. One draft PR; CI green on the PR and on a hand-started full run.

## Choices the owner may change

1. Marketing templates on the chat line only; no utility template in a broadcast.
2. Daily cap is a setting, default 500, over all broadcasts in the academy's day, the test included.
   A large group takes several days at 500, so the offer end must leave room.
3. Messages leave between 10:00 and 21:00 academy time (two settings); a broadcast waits and goes on
   by itself the next morning.
4. Failed broadcast messages ring nobody; they show in the report with Meta's reason. The one bell
   a day for a stopped line stays.
5. The opt-out lives on `contact_identities`; one number out = the person out; marketing only. For
   a family or teacher the stop word counts as the whole message or as a reply to a broadcast; for a
   lead it works as today. Meta's 131050 sets it. Staff with `broadcast.send` may set it; lifting a
   person's own stop needs a confirmation and an audit row.
6. Existing stops (`follow_up_paused_by = 'lead'`) are copied by an additive backfill.
7. A family with two numbers gets the message on its main number, never a child's own.
8. «Never answered» = our message is the last one and older than N days (default 2). «Said they
   will subscribe» = the student and lead statuses plus an unpaid package, and a tag once tags exist.
9. Running = lessons left on a package, a paused course, or a future lesson.
10. Phone gets the whole flow in «المزيد» of the admin tree; web in the admin tree. A custom role
    with `broadcast.send` built on the admin role sees the page; without `inbox.read`, counts only.
11. The message shows in the person's chat like any other template message.
12. Three steps instead of the board's four: the time is chosen in the review step.
13. At most 5 rows in the queue at once and a feed every 30 s: a staff reply waits about 8 s more,
    about 2.5 minutes once at worst, when the provider stops answering (then staff
    replies wait for it anyway); at most 600 an hour.
14. Groups are exclusive in the order finished, trial, will subscribe, never answered.
15. A person who got any broadcast in the last 7 days is left out (editable per broadcast).
16. The offer end is required, at most 30 days ahead, and ends with the academy's day.
17. The test message is optional; the review step and the confirm say when none was sent.
18. A broadcast never opens a closed chat in the inbox; a reply does, as today.
19. A broadcast row cannot be retried from its bubble in the chat, only from the report.
20. A broadcast pauses at its first message the provider did not confirm (`provider_slow`).
21. One bell when a broadcast stops by itself (not for a stop by staff, and the empty balance keeps
    its own bell).
22. Days are whole academy days, and a start is refused only when more people would get the message
    than were confirmed.

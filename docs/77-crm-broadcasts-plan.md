# 77 · The CRM inside the platform: build plan (phase 6, broadcasts)

> Executors: build task by task, test first (rule 14); steps use checkboxes. Read the design
> (`docs/77-crm-into-platform.md` §4, §5, §7, §8, §11), the phase 3 and phase 5 plans
> (`docs/77-crm-contacts-plan.md`, `docs/77-crm-pipeline-plan.md`) and the boards
> `docs/design/crm/Broadcast*.dc.html` first. Layout follows the boards; where a board shows data
> the platform does not hold, this plan wins. It builds only §11 item 6.
> Code references: `api/` = `apps/api/src/modules/`, `web/` = `apps/staff-web/src/`,
> `phone/` = `apps/staff-mobile/src/`, `mig/` = `packages/db/supabase/migrations/`,
> `S/` = `api/messaging/whatsapp/sender/`, `C/` = `api/messaging/numbers/crm/`.
> «P5» = phase 5 (#1663 board, #1664 deals); its names are read from `origin/feat/crm-deals`.

**Goal:** «البث» on web and phone behind `crm_broadcasts_enabled` (exists, default off): an admin
picks a group of people, an approved marketing template and a time, sends one test to their own
phone, and sends. The platform then feeds the existing send queue a few messages at a time, inside
the academy's hours and a daily cap, checks every person again right before their message, never
sends one person the same broadcast twice, stops by itself on an empty balance or a template
problem, and keeps a report per person with Meta's reason. The one real campaign (four groups, one
template each, a test first, batches, one retry of the failures, a tag per group) can be repeated
with no other tool and no SQL.

**Architecture:** two tables. `broadcasts` holds the draft, the state and its reasons.
`broadcast_recipients` holds one row per person and per phone, written once at the start from one
SQL audience function. A job, `crm-broadcast-feed`, calls one SQL function every 30 s that keeps at
most **10** broadcast messages in flight academy-wide: it re-runs the same audience function for
the next few people, inserts their rows into `messages` (the existing queue, chat lane), and marks
them `fed`, all in one transaction under one advisory lock. The sender, the webhook and the chat do
the rest as for any template message. Every state change is one SQL function that writes the
audit row and tells `broadcast.updated` in the same transaction. The opt-out is three nullable
columns on `contact_identities`.

**Tech:** as in phase 5. No new dependency on web or phone. Mobile ships over the air.

## What it needs from phase 5 (confirm before Task 2)

#1663 and #1664 merged into develop: migrations `20261230000100` to `20261230000170` there, and:
- `public.crm_pipeline_send(kind, payload)` (P5 `mig/20261230000110_lead_status_event.sql`): the
  realtime send under `crm_inbox_changed`, topic `inbox:staff`. Broadcasts reuse it, no copy.
- `public.crm_inbox_scope(viewer, as_role)` and `crm_inbox_holds(role_id, key)` (newest bodies in
  `mig/20261229000150_contact_page.sql`): base role and keys in SQL.
- `apps/api/src/common/db/migration-rules.test-util.ts` (`describeMigrationRules`), the scroll
  helpers in `e2e/support/platform/scroll-areas.ts`, `probeCuts` in
  `e2e/support/sales/crm-pipeline/layout.ts`, `refreshCrmBatch` in
  `packages/client-core/src/messaging/templates/crm/inbox/glue/crm-live-batch.ts`, and
  `CrmGateModule, CrmSection, CrmSectionGate` exported from `api/messaging/numbers/index.ts`.
If one is missing on develop, write the real name here in the first commit; if a whole piece is
missing, stop and say so in the PR.

## Left out (one line each)

- **Contacts bulk bar «إرسال بث»**: contacts is off, and 100 picks fit none of the big groups; the
  draft API takes a group, so the button can come later without a new route.
- **Several groups or a free filter in one broadcast**: the campaign is four broadcasts; «in
  another broadcast» keeps them apart.
- **Utility templates, media headers, link variables, Instagram and Messenger**: answer 1 and §7.
- **Reading Meta's tier and quality rating**: nothing reads them today; the codes that come with a
  falling rating stop the broadcast instead (see «Stops»).
- **A per-person bell for failures**: answer 4. The report holds them.
- **Editing a started broadcast, copying a broadcast, A/B, links with tracking, statistics
  across broadcasts**: not needed to repeat the campaign.
- **A confirmation message after «إيقاف»**: none exists today; Meta counts it as marketing.
- **Changes to the shared sender's picking order or a new queue**: the feeder keeps the queue
  small instead.
- **Moving `broadcast_recipients` in `crm_contacts_merge` / `crm_contact_absorb`**: the row keeps
  its phone, `contact_id` is `on delete set null`, and each batch finds the person again by phone.

## Decided rules

### Who sees what
- Every route: `@CrmSection('broadcasts')` (404 `crm_section_off` while off, no repo call) and the
  key `broadcast.send` (admin only by default, `packages/catalog/src/permissions/catalog.crm.ts:26`).
  A teacher-based role is refused whatever its keys (fixed privacy rule, docs/77 §5).
- Names and numbers (the recipient list, the preview's person, the test phone hint) only when
  `crm_inbox_scope(viewer).can_read` and the base role is admin or sales. Without them: counts,
  reasons and the bar only; the list route answers 403 `names_hidden`. Reason: answer 10.
- Web: admin tree only (`/admin/broadcasts`), so a sales-based custom role cannot open it, as
  phase 5 found. Phone: a row in «المزيد» of the admin tree only.
- The job reads the database as the service role; nothing in a batch depends on who started it
  (contacts map trap 14).

### The audience (one function, three uses)
`crm_broadcast_audience(p_audience jsonb, p_now timestamptz, p_mode text, p_contacts uuid[])`
returns `(contact_id, phone_e164, reason)`: every member of the group, `reason` null when they get
the message, else the first matching reason. Modes: `build` (preview and start) and `batch` (the
check before each batch and of rows in flight; `p_contacts` limits it). The preview counts its
rows, the start inserts them, the batch reads them: a count is always the rows.

`p_audience` (zod `broadcastAudienceSchema` in shared; SQL checks it again and raises `22023
audience_invalid` on an unknown group or a missing field; never a default):
`{ group, silent_days?, quiet_days, tag_id? }`.

| Group | Members (all on the contact's own records and on every lead on its WhatsApp numbers) |
|---|---|
| `package_ended` | a student of the family `pending_renewal`, `expired` or `churned` |
| `trial_attended` | a held trial of the family's students: the trial predicate of `mig/20261015000442` lines 14-20, status completed or late, attendance not absent or excused (copy the join of `trialFactsOf`, not P5's call) |
| `will_subscribe` | a student `pending_subscription` or with an unpaid package (`v_student_list.package_unpaid`), or a lead `trial_booked` or `interested_no_slot` |
| `no_reply` | our message is the newest of all the person's chats (`thread_summaries.last_direction = 'outbound'`) and older than `silent_days` (1-30, default 2) |
| `tag` | holds the tag `tag_id` (not archived); the step hides this group while no tag exists |

Reasons, in this order (first match wins), enum `BROADCAST_SKIP_REASONS`:
1. `no_whatsapp`: no WhatsApp number, or only a child's own (`guardian_phones.student_id` set).
2. `opted_out`: any WhatsApp identity of the person has `marketing_opt_out_at`.
3. `running`: lessons left on a package (`v_subscription_balance.remaining > 0`, not cancelled), a
   paused course (`course_pauses.resumed_at is null`), or a lesson scheduled or confirmed in the
   future, for any student of the family or of a family reached through
   `leads.converted_guardian_id` or `guardian_phones` by the person's numbers (answer 9).
4. `staff`: `contacts.teacher_id`, a `teachers.phone_e164` or `profiles.phone_e164` among the
   numbers, or an academy number (`wa_numbers.display_phone_e164`).
5. `test`: a `profiles.is_test` by phone or a `students.is_test` in the family.
6. `lost`: a lead with status `lost` on any of the numbers.
7. `wrote_recently`: an inbound message on any number within `quiet_days` (0-30, default 2).
8. `other_broadcast`: build: a recipient row of another broadcast that is not draft or cancelled,
   still `pending` or `fed` within 7 days; batch: only a row of another broadcast `fed` within 7
   days. So the four groups stay apart when built in order, and a person in two live broadcasts
   gets the first one fed.
9. `duplicate` (batch only): another recipient of this broadcast now belongs to the same contact
   (a merge since the start) and was fed or is in this batch.
10. `left_group` (batch only): no longer a member.
11. `too_long` (batch only): the filled body is over 1024 characters.

The phone (answer 7): the family's `guardian_phones.is_primary` number with `student_id` null when
it is one of the contact's WhatsApp identities; else the identity with the newest inbound; else the
oldest identity. Never a child's own number. Contacts: `emptied_at is null`; own numbers out.

### States
Broadcast `state` (enum `BROADCAST_STATES`) and who moves it:

| From → to | By | Function | Audit action |
|---|---|---|---|
| (none) → draft | staff | API insert | `create` |
| draft → draft | staff | API update where `state = 'draft'` | none (drafts only) |
| draft → scheduled | staff, confirmed count | `crm_broadcast_start` | `start` |
| draft, scheduled, sending, paused → cancelled | staff | `crm_broadcast_cancel` | `cancel` |
| scheduled → sending | job, at `send_at` | `crm_broadcast_tick` | `sending` (actor null) |
| sending → paused | staff | `crm_broadcast_pause` | `pause` |
| sending → paused | job, with `pause_reason` | `crm_broadcast_tick` | `auto_pause` |
| paused → sending | staff | `crm_broadcast_resume` | `resume` |
| sending → done | job, nothing pending or in flight | `crm_broadcast_tick` | `finish` |
| done, paused, sending → sending | staff, retry | `crm_broadcast_retry` | `retry` |

- `pause_reason` (enum): `staff`, `balance`, `template_off`, `template_changed`, `line_off`,
  `line_blocked`, `meta_limit`, `interrupted`. Set only with `paused`.
- `waiting_reason` with `resume_at` (enum, only while `sending`): `quiet_hours`, `daily_cap`,
  `messaging_off`. Not a state: the job clears it and goes on by itself.
- Recipient `status` (enum): `pending` → `fed` (its row is in `messages`) → final by the message;
  `pending` → `skipped` (with `reason`), `cancelled`, `expired` (offer ended before it was fed).
  `fed` → `pending` only when its message provably never left (below), with `attempt + 1`.
- What the report shows is derived from the recipient and its message, never counted up
  (outcome enum `BROADCAST_OUTCOMES`): `waiting` (pending, or fed and queued), `sent`,
  `delivered`, `read`, `failed`, `maybe` (failed `uncertain`, or `expired` with `attempts > 0`),
  `left_out` (skipped), `cancelled`, `expired`.
- Every function above takes the feed lock first (below), changes the rows by compare-and-set,
  writes `audit_log (actor_id, entity 'broadcasts', entity_id, action, before, after)` with ids and
  counts only, and calls `crm_broadcast_tell(id)` (outbox `broadcast.updated` + `crm_pipeline_send`,
  each in its own guarded block as P5's trigger does), all in one transaction.

### Never the same broadcast twice
- `broadcast_recipients`: `unique (broadcast_id, contact_id)` and `unique (broadcast_id,
  phone_e164)`. The message's `dedup_key` is `broadcast:<recipient_id>:<attempt>`; `messages.
  dedup_key` is unique and the insert is `on conflict do nothing`.
- A row goes back to `pending` only when its message never left: cancelled by us while `queued` and
  not `sending` (compare-and-set, the `ReopenCancelRepo.cancelQueued` model,
  `S/window/manual-send/reopen-cancel.repo.ts:45-62`), or `expired` with `attempts = 0`. Every
  other end is final for that recipient.
- `uncertain`, and `expired` with `attempts > 0`, are `maybe`: never in a bulk retry. Staff can open
  the chat from the report row to look.
- Retry (bulk only) takes `failed` rows whose code is in `BROADCAST_RETRY_CODES` (131049 once 24 h
  have passed since it failed, 131048, 130429, 131056, 80007, 4, 131042, `wa_line_down`), at most
  twice per recipient (`retries`), copying the code to `first_error_code` first. The batch check
  runs again, so a person who wrote since is `wrote_recently`.
- The chat's own retry button refuses a broadcast row: a new refusal `broadcast_owned` in
  `S/retry-refusal/retry-refusal.ts` for `dedup_key` starting `broadcast:` (the report owns it).
- Death at any point: a tick is one transaction, so it commits all or nothing. A death after the
  commit leaves rows the sender's 30 s timer takes. The sender's claim and its `sending` lease make
  a row leave at most once (`S/sender.repo.ts:92-112`). Two workers: `pg_try_advisory_xact_lock`
  on the feed key; the loser returns 0. Resume and retry only flip rows to `pending`.
- Merge between start and send: the batch resolves each pending phone to its contact now
  (`contact_identities`), so two rows of one person meet there: `duplicate`.

### A broadcast never slows staff work
- At most 10 broadcast rows are `queued` in `messages` at once, academy-wide. They carry
  `scheduled_for = now`; staff replies and staff templates carry none, and the sender sorts null
  first (`S/sender.repo.ts:81`). The chat lane sends one row at a time, about 1.6 s each
  (docs/42 §1), 50 rows a pass (`S/message.sender.ts:24`), and a kick adds one pass.
- **Worst delay of a staff reply**: it arrives just after a pass took the 10 broadcast rows: 10 x
  1.6 s = 16 s, then it is first in the kicked pass. Without the cap a 1,000-row backlog with
  null `scheduled_for` would be about 27 minutes (queue map §2). Reminders and login codes use
  the notifications line (main lane) and never meet these rows.
- Every row is stamped `line = 'chat'` (the API checks `templateStamp(template)`,
  `S/send-line.ts:39-44`, before each tick and passes the result), `created_by` null (so a waiting
  chat is never marked answered, `mig/20261227000110_inbox_status.sql:28-50`), `body` null (the
  chat draws the template with its footer and buttons: answer 11), `expires_at` set.
- Inserts are at most 10 rows a transaction, sorted by phone, so the per-phone locks the message
  triggers take are short and in one order.
- A broadcast row never opens a closed chat that was never used: `crm_inbox_status_follow` is
  replaced with one more condition, `coalesce(new.dedup_key, '') not like 'broadcast:%'`, on its
  «open a never used chat» update and its lock (newest body `mig/20261229000140`, every other line
  kept). Otherwise 1,000 closed chats would fill «open». A reply opens it as today.

### The empty balance (prepaid credits)
- The first broadcast row refused with Kapso's 402 becomes `wa_payment_hold`; the sender holds the
  chat line's templates, staff templates too, in memory (`S/hold/payment-holds.ts`). That hold is
  the balance's doing, not the feeder's: the feeder's part is to stop probing and to end it.
- The next tick sees `wa_payment_hold` on a row in flight: the broadcast goes `paused`,
  `pause_reason = 'balance'`, its in-flight rows still `queued` and not `sending` are cancelled and
  their recipients go back to `pending`. So at person 300 of 1,000: 290 or so sent, up to 10
  cancelled and waiting again, 700 pending; nothing fails, nothing expires after 48 h.
- The owner sees, on the list, the report and the phone: «توقف البث: نفد رصيد خط الدردشة. اشحن
  الرصيد ثم اضغط «استئناف».» and, as today, one bell a day for the line. The review step warns
  when a chat-line row is held now. After the top-up they press «استئناف».
- Resume from `balance` sets `release_hold`. The next tick, in the worker where the hold lives,
  calls the sender's `PaymentHolds.lift` for the chat line (export it from the sender's index;
  the builder checks the `HoldAt` shape), clears the flag and feeds 10. The held staff templates
  are due at once. If the balance is still empty, one row is the new probe and it pauses again.

### Stops, waits and the end
- **Template paused, disabled or missing at Meta**: before each batch the tick checks
  `message_templates.status = 'approved'` (else `template_off`); a row failed with 132015, 132016
  or 132001 does the same. **Edited**: `template_hash` (md5 of meta_name, language, category,
  header_format, body_ar, footer_ar, params, buttons) stored at the start; a different hash is
  `template_changed`. Resume then needs `confirmed: true` after the new preview, and stores the new
  hash. Old bubbles read the new text: the confirm says so. Nothing writes `message_templates`.
- **Falling quality**: 131031 or 368 on a row is `line_blocked`; 131048 (Meta's spam limit) is
  `meta_limit`. Both stop at once; a person resumes.
- **Line**: the chat line not configured, or the template's line not `chat`: `line_off`.
- **Switch off mid way, or a long outage**: the job does nothing while off; rows already in
  `messages` (10 at most) go out. When a tick finds a `sending` broadcast whose
  `coalesce(resume_at, last_fed_at)` is over 30 minutes old, it pauses it as `interrupted`, so
  nobody is surprised by sending that starts again by itself.
- **Quiet hours**: rows enter only while the academy's local time is in
  [`crm_broadcast_hours_from`, `crm_broadcast_hours_to`) (10 and 21), and not in the last 5 minutes.
  Outside: `waiting_reason = 'quiet_hours'`, `resume_at` = the next opening. A row's `expires_at`
  is the closing time of that day (or the offer's end if sooner); one not sent by then expires with
  `attempts = 0` and its recipient is fed again the next morning.
- **Daily cap**: `crm_broadcast_daily_cap` (500) over all broadcasts in the academy's day,
  counted from `broadcast_recipients.fed_at` (partial index). Reached: `daily_cap` until the next
  opening. A row fed again the same day counts once: its first message never left.
- **messaging_enabled off**: `messaging_off`, nothing fed, nothing fails.
- **The offer's end** (`offer_ends_at`, optional, the end of a chosen day in the academy's zone,
  at least the start day): rows carry it in `expires_at`; at that time every `pending` recipient
  becomes `expired` and the broadcast ends.
- **Done**: no `pending` and no `fed` row whose message is `queued`.

### The opt-out (answer 5, 6)
- `contact_identities`: `marketing_opt_out_at timestamptz`, `marketing_opt_out_source text`
  (`person`, `meta`, `staff`), `marketing_opt_out_by uuid` (profiles). One number out = the person
  out. It stops broadcasts only: the sender never reads it.
- Set by: a stop word (`packages/shared/src/messaging/replies/quick-reply.ts:39`) from a lead as today, and from a family or
  teacher only when it is the whole message (trimmed, folded) or a reply to a broadcast row
  (`reply_to_message_id` → `dedup_key like 'broadcast:%'`), through
  `crm_marketing_opt_out(p_phone, p_source, p_by)`, which calls `crm_contact_ensure` first and is
  repeatable; Meta's 131050 from the sender or the status webhook, for any row (source `meta`); and
  staff with `broadcast.send`, from the person's panel in the chat, for all their numbers. Lifting a
  `person` or `meta` stop needs `confirmed: true` and the words say Meta may still refuse.
  Each change writes `audit_log (entity 'contact_identities', action 'opt_out_set' or
  'opt_out_lift')` in the same function. The lead pause stays exactly as today.
- Backfill (own migration, bounded batches, only `where marketing_opt_out_at is null`): leads with
  `follow_up_paused_by = 'lead'`, joined to identities by phone, source `person`, time from the
  newest audit row of that stop or else the lead's `updated_at`. No existing value changes.
- The two do-not-message families are entered with the switch after deploy (owner's steps).
- Recorded whatever the section switch says: it is consent, and it must be there when the section
  is turned on.

### Bells
`failurePush` (`S/pause/failure-push.ts`) and `pushFailed`
(`api/messaging/webhook/status/webhook.status.service.ts:71-78`) skip rows whose `dedup_key` starts
`broadcast:` (shared predicate `isBroadcastKey`). The line's pause bell (payment, token) stays.

### The test message
`POST /crm/broadcasts/:id/test` queues the filled template to the viewer's own
`profiles.phone_e164`, never a typed number, `dedup_key broadcast:<id>:test:<n>`, `created_by` the
viewer, expiring in 1 h; 5 a broadcast. The start refuses with 409 `test_first` until a test of the
current template and variables was queued (`test_hash`). No phone in the profile: 409 `no_phone`.

### The variables
`params`: `{ "1": { source: 'first_name' | 'full_name' | 'text', fallback | text } }`, one entry per
`{{n}}`. SQL fills them per person: a name with 7 or more digits (Arabic digits too) or blank is no
name (`crm_pipeline_name`'s rule), whitespace collapses to one space (Meta's 132018), 60
characters at most, else the fallback. The fallback and the text pass the shared free-text
schema (no line break, at most 60). The preview shows the first person who gets it (names only
with inbox.read; else the fallbacks).

## Words (Modern Standard Arabic; English beside)

New group `crm.broadcasts` in both files, same keys and placeholders, Western digits.

| Key | Arabic | English |
|---|---|---|
| title / new | البث / بث جديد | Broadcasts / New broadcast |
| empty | لا بث بعد. ابدأ بثًا جديدًا لمجموعة من العملاء. | No broadcasts yet. Start one for a group of contacts. |
| steps | الجمهور · الرسالة · الموعد · المراجعة والإرسال | Audience · Message · Time · Review and send |
| phone steps | الجمهور · الرسالة · المراجعة | Audience · Message · Review |
| groups | انتهت باقتهم · حضروا حلقة تجريبية · قالوا سيشتركون · لم يردوا على رسالتنا · وسم | Package finished · Attended a trial · Said they will subscribe · Did not answer us · Tag |
| silent | رسالتنا هي الأخيرة منذ {n} أيام على الأقل | Our message is the last one for at least {n} days |
| quiet | استبعد من كتب إلينا خلال آخر {n} أيام | Leave out anyone who wrote in the last {n} days |
| reach | يصل إلى {n} · مستبعدون {m} | Reaches {n} · Left out {m} |
| reasons | لا رقم واتساب · طلب إيقاف الرسائل · باقة جارية أو حلقة قادمة · معلم أو موظف أو رقم الأكاديمية · حساب تجريبي · عميل مفقود · كتب إلينا مؤخرًا · ضمن بث آخر · مكرر · لم يعد ضمن المجموعة · الرسالة أطول من المسموح | No WhatsApp number · Asked to stop · Running package or coming lesson · Teacher, staff or academy number · Test account · Lost lead · Wrote to us recently · In another broadcast · Duplicate · No longer in the group · Message too long |
| line note | يُرسل البث من خط الدردشة على واتساب، بقالب تسويقي وافقت عليه ميتا. | Broadcasts go from the chat line on WhatsApp, with a marketing template Meta approved. |
| no template | لا قالب تسويقي معتمد على خط الدردشة. أنشئ قالبًا من «القوالب» وانتظر موافقة ميتا. | No approved marketing template on the chat line. Create one under Templates and wait for Meta. |
| fallback | وإن لم يوجد: | If missing: |
| time | الآن · في موعد | Now · At a time |
| hours | تخرج الرسائل بين {from} و{to} بتوقيت الأكاديمية، وحتى {cap} رسالة في اليوم لكل البث. | Messages leave between {from} and {to} academy time, up to {cap} a day for all broadcasts. |
| estimate | يكتمل في نحو {days} أيام. | Takes about {days} days. |
| offer | ينتهي العرض في | Offer ends on |
| test | أرسل رسالة تجريبية إلى رقمك | Send a test to your number |
| test state | أُرسلت التجربة · تنتظر · تعذّر إرسالها | Test sent · Waiting · Test failed |
| test first | أرسل رسالة تجريبية أولًا وتأكد منها على هاتفك. | Send a test first and check it on your phone. |
| send | إرسال إلى {n} | Send to {n} |
| confirm | سيُرسل القالب «{template}» إلى {n} شخصًا، ويُستبعد {m}: {reasons}. لا يمكن سحب رسالة بعد خروجها. | «{template}» goes to {n} people; {m} are left out: {reasons}. A message cannot be taken back once it leaves. |
| changed | تغيّر العدد منذ المعاينة: صار {n}. راجع ثم أكّد. | The count changed since the preview: now {n}. Check and confirm. |
| states | مسودة · مجدول · يُرسل · متوقف · انتهى · أُلغي | Draft · Scheduled · Sending · Stopped · Finished · Cancelled |
| waits | ينتظر حتى {time}: خارج ساعات الإرسال · بلغ الحد اليومي · الإرسال متوقف من الإعدادات | Waiting until {time}: outside sending hours · daily cap reached · sending is off in settings |
| balance | توقف البث: نفد رصيد خط الدردشة. اشحن الرصيد ثم اضغط «استئناف». | Stopped: the chat line has no credit. Top it up, then press Resume. |
| other stops | أوقفته أنت · القالب لم يعد معتمدًا · تغيّر نص القالب، راجعه ثم استأنف · خط الدردشة غير متاح · ميتا قيّدت الخط · ميتا حدّت الإرسال · انقطع الإرسال طويلًا | Stopped by staff · Template no longer approved · Template text changed, check and resume · Chat line unavailable · Meta restricted the line · Meta limited sending · Sending was interrupted |
| actions | إيقاف · استئناف · إلغاء · إعادة المحاولة للفاشلة ({n}) · وسم المستلمين | Stop · Resume · Cancel · Retry failed ({n}) · Tag recipients |
| retry confirm | ستُعاد {n} رسالة فشلت. {later} تصبح قابلة للإعادة {time}. لا تُعاد التي ربما وصلت. | {n} failed messages will be retried. {later} become retriable {time}. Ones that may have arrived are not retried. |
| outcomes | تنتظر · أُرسلت · وصلت · قُرئت · فشلت · ربما وصلت · مستبعدون · أُلغيت · انتهى العرض | Waiting · Sent · Delivered · Read · Failed · May have arrived · Left out · Cancelled · Offer ended |
| names hidden | لا تملك صلاحية رؤية الأسماء والأرقام. | You cannot see names and numbers. |
| opt-out | لا يستقبل رسائل تسويقية | No marketing messages |
| lift | طلب هذا الشخص إيقاف الرسائل بنفسه. رفع الإيقاف لا يلزم ميتا. هل تريد المتابعة؟ | This person asked to stop. Lifting it does not bind Meta. Continue? |
| refusals | لا تملك صلاحية البث. · أضف رقمك في ملفك الشخصي أولًا. · تعذّر قراءة الجمهور. · تعذّر الحفظ. تحقق من الاتصال وحاول مرة أخرى. | You cannot send broadcasts. · Add your number to your profile first. · The audience could not be read. · Could not save. Check the connection and try again. |

`sendErrorReason` already words Meta's codes; `crmSections.rows.broadcasts.extra` becomes
«حد يومي: {cap} رسالة» / "Daily cap: {cap} messages" with the setting's value.

## Data (migrations `20261231000100` to `20261231000199`, expand only)

Header form of `mig/20261229000120_contact_ensure.sql`: what and why, `Idempotent.`,
`MANUAL ROLLBACK`, `set local lock_timeout = '5s'`; every function `security definer set
search_path = ''`, `revoke all … from public, anon, authenticated`, `grant execute … to
service_role`; warnings print codes and ids, never a phone. Load supabase-postgres-best-practices.

| File | Contents | Rollback |
|---|---|---|
| `…100_broadcast_tables.sql` | `broadcasts` (id, name 1-80, state, pause_reason, waiting_reason, resume_at, audience jsonb, template_key text, params jsonb, template_hash, test_hash, test_count, send_at, offer_ends_at, confirmed_total, release_hold, last_fed_at, created_by, created_at, started_by, started_at, finished_at, updated_at; checks per enum, `pause_reason is null or state = 'paused'`). `broadcast_recipients` (id, broadcast_id fk cascade, contact_id fk `on delete set null`, phone_e164 E.164 check, status, reason, message_id fk messages `on delete set null`, attempt, retries, first_error_code, fed_at, created_at; the two uniques). Indexes: `(state, created_at desc, id desc)`; recipients `(broadcast_id, status, id)`, `(message_id)`, `(fed_at) where fed_at is not null`, `(phone_e164) where status in ('pending','fed')`, `(contact_id)`. RLS on, no policy, `revoke all` from anon and authenticated, as `domain_events`. No foreign key to `message_templates` (never couple to its writes). | drop both tables |
| `…110_identity_opt_out.sql` | the three columns (nullable, no default; source check), partial index `(contact_id) where marketing_opt_out_at is not null`; `crm_marketing_opt_out(phone, source, by)`; `crm_marketing_opt_out_set(contact, on, by, confirmed)` | drop functions; drop columns only after the code rollback |
| `…120_opt_out_backfill.sql` | the backfill in batches of 500 | none needed (additive) |
| `…130_broadcast_audience.sql` | `crm_broadcast_audience(jsonb, timestamptz, text, uuid[])`, `crm_broadcast_params(uuid, uuid)` (filled values for one person), `crm_broadcast_counts(jsonb, timestamptz)` (reason → count) | drop functions |
| `…140_broadcast_writes.sql` | `crm_broadcast_tell`, `_start(id, actor, expected, now)`, `_pause`, `_resume(id, actor, confirmed)`, `_cancel`, `_retry(id, actor, expected, now)`, `_test(id, actor, now)`, `_tag(id, tag, actor)` (tags sent recipients through `crm_contacts_tag_one`, one `contact.tag_added` per real add, as phase 3 does) | drop functions |
| `…150_broadcast_feed.sql` | `crm_broadcast_tick(p_now, p_opts jsonb)` → `{fed, release_hold, changed[]}` | drop function |
| `…160_broadcast_status_follow.sql` | `crm_inbox_status_follow` with the broadcast condition; a text test proves every other line of `…20261229000140` is kept | re-create the 20261229000140 body |
| `…170_broadcast_report.sql` | `crm_broadcast_report(id, viewer, outcome, cursor, limit)` and `crm_broadcast_outcomes(id)` | drop functions |

**One lock order** (docs/77-crm-contacts-plan «One lock order for a chat» extended):
1. `pg_advisory_xact_lock(hashtext('crm_broadcast_feed'))` (try-lock in the tick; blocking, with
   the function's `lock_timeout = '3s'`, in the staff functions), 2. the `broadcasts` row(s) `for
   update`, by id, 3. recipient rows, by id, 4. `messages` inserts and cancels sorted by phone (their
   triggers take `pg_advisory_xact_lock(850, hashtext(phone))`), 5. audit and event. No broadcast
   function locks an identity, a contact or a conversation. `crm_marketing_opt_out` takes lock 850
   through `crm_contact_ensure`, then the identity row, and never a broadcast lock.

**The tick, in order** (one transaction; `p_opts`: cap, from_hour, to_hour, tz, max_in_flight 10,
chat_ok, messaging_on, from the API):
1. Try the feed lock, else return `{fed: 0}`.
2. `scheduled` with `send_at <= now` → `sending`.
3. For each `sending` or `paused` broadcast, rows in flight: a stop code → pause with its reason
   (the pause cancels the rest, below); `expired` with `attempts = 0` → `pending`, attempt + 1;
   still `queued`, not `sending` and fed over 2 minutes ago → the batch check; failing → cancel the
   message and mark the recipient `skipped` with the reason.
4. For each `sending` broadcast, oldest start first: template, hash, line, offer end,
   `interrupted`, hours, `messaging_on`, cap; a stop pauses, a wait sets `waiting_reason`.
5. Feed `least(max_in_flight - in_flight_total, cap_left)` pending rows `for update skip locked`
   by id, batch-check them, insert the passing ones, mark them `fed`.
6. Nothing pending or queued → `done`. `crm_broadcast_tell` once per changed broadcast.
Pausing (staff or job) cancels in-flight rows still `queued` and not `sending`, with
`status = 'failed'`, `error_code = 'broadcast_cancelled'`, `expires_at = now()`, and puts their
recipients back to `pending`, attempt + 1. A row already `sending` is left to finish.

**Plans**: an SQL spec seeds 5,000 contacts (reuse `e2e/support/messaging/crm-contacts/load.ts`)
with families, lessons, leads and summaries and checks, with EXPLAIN, that `crm_broadcast_counts`
for each group runs under 2 s, that a tick of 10 uses the recipient indexes, and that the cap count
uses the `fed_at` index.

`packages/db/src/types.ts` is edited with the migrations (no local stack on the owner's PC).

## API (`C/broadcasts/`, its own Nest module, admin `access-before.json` lines)

| Route | Use |
|---|---|
| `GET /crm/broadcasts?state&cursor` | list, 25 a page, keyset `(created_at, id)`, with counts per outcome and `server_now` |
| `POST /crm/broadcasts` | new draft `{ name? }` → 201 `{ id }` |
| `GET /crm/broadcasts/:id` | the broadcast, usable templates (`broadcastTemplateOk`, so no `messages.read` is needed), settings (cap, hours, zone), `line_held`, `estimate_days`, outcomes, `server_now`, `can_names` |
| `PUT /crm/broadcasts/:id` | edit a draft (409 `not_draft`) |
| `GET /crm/broadcasts/:id/preview` | counts per reason and the sample person's values |
| `POST /crm/broadcasts/:id/test` | the test message |
| `POST /crm/broadcasts/:id/start` `{ expected, confirmed: true }` | 202; 409 `audience_changed {counts}`, `test_first`, `template_not_ready`, `audience_invalid` |
| `POST /crm/broadcasts/:id/{pause,resume,cancel}` | 200 with the state; 409 `state_changed` |
| `POST /crm/broadcasts/:id/retry` `{ expected }` | 202; 409 `retry_changed {n, later}` |
| `POST /crm/broadcasts/:id/tag` `{ tag_id }` | 200 `{ tagged }` |
| `GET /crm/broadcasts/:id/recipients?outcome&cursor` | 25 a page; 403 `names_hidden` |
| `GET`, `PUT /crm/broadcasts/opt-outs/:conversationId` | the switch in the chat panel |

Start, resume and retry kick the job (`@BackgroundJob` kick). Long routes (`start`, `preview`) go
in `packages/client-core/src/core/http/timeouts.ts`. Every body, query, param and response is zod
in `packages/shared/src/messaging/chat/crm/broadcasts/`.

## Job

`CrmBroadcastFeedJob` (`C/broadcasts/feed/`), modelled on `C/contacts/import/crm-contact-import.job.ts`:
`@BackgroundJob({ name: 'crm-broadcast-feed', kick })`, a ticker every 30 s (the sender's own
interval; server work, not client polling). A pass: `gate.on('broadcasts')` else return; read
the three settings, `academy_timezone` and `messaging_enabled` (an error = do nothing); `chat_ok`
from `templateStamp`; call the tick; on `release_hold` call `PaymentHolds.lift` for the chat line;
when `fed > 0` kick the chat lane as `Outbox.queue` does (`api/messaging/inbox/send/outbox.ts:62`).
A pass is one short transaction, so shutdown and staleness rules hold. The log holds ids and
counts, never a phone.

## Events and live

- One kind, `broadcast.updated { broadcast_id }` (strict, ids only): catalogue
  `packages/shared/src/schemas/events/events.schemas.ts`, `event-handlers.ts`, the ordered list in
  `events.lesson-flow.test.ts`, a new `events.broadcasts.test.ts`. Never one per recipient.
- Sent under `crm_inbox_changed` through `crm_pipeline_send`. Client map
  `packages/client-core/src/messaging/templates/crm/broadcasts/crm-broadcasts-live.ts` makes the
  list, the broadcast and its recipients stale through `refreshCrmBatch`, and everything on
  «joined again». A viewer without `inbox.read` hears nothing: every read is `refetchOnMount:
  'always'` and refreshes on focus (phone: `useScreenFocused`).
- Message statuses have no event: the report re-reads on `broadcast.updated`, which every tick
  that changed something sends (at most one per 30 s per broadcast).

## Web (`web/features/messaging/broadcasts/`, the folder's last slot)

- Routes `web/routes/admin/broadcasts/index.tsx` and `$broadcastId.tsx`; commit `routeTree.gen.ts`.
  Menu item after «مسار المبيعات» (`docs/design/crm/Nav.dc.html:36`) with a new `megaphone` icon in
  `packages/web-kit/src/components/ui/display/icon.tsx` (test first). `broadcastsNavCan` in `SectionShells.tsx`; the
  `ADMIN_PAGES` row last; the off page shows `FormAlert t.common.notFound` as contacts does.
- **List** (board `BroadcastList.dc.html`): title row «البث» + «بث جديد»; control row: kit `Tabs`
  (الكل، يُرسل، مجدول، مسودة، انتهى); one `DataTable` (`fill`, `stacked` under 768 px): name, template,
  state chip with its reason, one progress line «{sent} من {total}», date; a row opens the broadcast.
- **Broadcast page** `/admin/broadcasts/:id?step=`: a draft shows the wizard, any other state the
  report. Wizard: title row (back link and name), control row = the step bar (move booking's
  `WizardSteps` into web-kit as `StepBar`, test first with its showcase; both wizards use it), one
  step, `StickyBar` with back and next.
  1. Audience (board `BroadcastAudience.dc.html`): group as radio cards; `silent_days` under «لم
     يردوا»; `quiet_days`; one line «يصل إلى … · مستبعدون …» with «الأسباب» opening a Dialog
     that lists reasons and counts (a short list, not a table).
  2. Message (board `Broadcast.dc.html`): the line as text, template cards from the usable list
     only, a variable row per `{{n}}`, the preview (export `TemplatePreview`).
  3. Time: «الآن» or «في موعد» (date + 15-minute time, the meeting pattern
     `web/features/teaching/meetings/scheduled/ScheduleFields.tsx`, in the academy's zone sent by
     the server), the offer's end date, the hours sentence, the estimate.
  4. Review (board `BroadcastReview.dc.html`): a summary list, the reasons line, the test row,
     the balance warning when `line_held`, «إرسال إلى {n}» → a confirm Dialog with the sentence.
- **Report** (board `BroadcastReport.dc.html`, drawn stopped for the balance): title row: back,
  name, state chip, the main action (resume or stop) and «⋯» (cancel, retry, tag); the stop or wait
  sentence as the page subtitle; control row: `StackedBar` (sent, delivered and read, waiting,
  failed, may have arrived, left out; each with a glyph) whose segments filter the list; one
  `DataTable` of recipients (name, number, outcome, Meta's reason through `sendErrorReason`, a
  chat link). Without names: the bar and the counts only, with the «names hidden» line.
- The opt-out switch: a row in `CrmContactPanel` (`web/features/messaging/inbox/threads/crm`),
  shown when the section is on and the viewer holds `broadcast.send`.

## Phone (`phone/inbox/leads/crm/broadcasts/`, routes `app/(tabs)/more/broadcasts/`)

- A «المزيد» row «البث» under «جهات الاتصال», admin tree only (`use-more-screen.ts`, a row rule
  with tests as `contacts-row-shown.ts`), gated by `useBroadcastsAccess()` (model
  `use-contacts-access.ts`).
- **List** (board `BroadcastPhoneList.dc.html`): header, one chip row of states, one `LazyList` of
  cards (name, template, state with reason, one progress line), «بث جديد» as the header's button.
- **Wizard**, three steps as the header subtitle «خطوة {n} من 3»: Audience (board
  `BroadcastPhoneAudience.dc.html`: the five groups as one radio list, the days as kit steppers, the
  reach line opening a Sheet of reasons); Message (template list, variables, preview); Review
  (board `BroadcastPhoneReview.dc.html`: the time as a row opening a Sheet «الآن / في موعد / ينتهي
  العرض», the summary, the test button, «إرسال إلى {n}» with `InlineConfirm`). One scroll area, the
  buttons in `ButtonRow` at the end.
- **Report** (board `BroadcastPhoneReport.dc.html`): header with the state, the stop sentence and
  its button, one chip row of outcomes with counts (no chart on the phone, on purpose), one
  `LazyList` of recipients; stop, resume, cancel, retry and tag in the kit `MenuSheet`.
- The opt-out switch in `CrmChatBar/ContactSheet`, a sibling of `ContactPanel`.
- JS only; paste `node tools/scripts/ci-checks/native-changes.mjs`.

## Settings

`crm_broadcast_daily_cap` (int, 1-5000, default 500, public for the sections text),
`crm_broadcast_hours_from` (int 0-23, default 10), `crm_broadcast_hours_to` (int 1-24, default 21,
greater than from: checked where the values are saved), in `packages/settings/src/domains/crm/`
and a new value group `broadcasts` (the `messages` and `crm` groups are full), editable on the
settings values page. No SQL reads them: the job passes them, so no seed pin is needed. Every
registry of the platform map §11 «a new setting» applies.

## Tests (each failing first; SQL and browser specs are «not run yet» until the full run)

- **Pure (shared, Stryker)**: the audience schema (unknown group refused, no default), the usable
  template rule (every row of templates map §4), the retry codes and their 24 h rule, the outcome
  of a recipient and message pair, the state table (every allowed and refused move), the window and
  cap arithmetic (`nextOpening`, `capLeft`, crossing midnight, DST-free zones and Asia/Riyadh).
- **SQL** (`e2e/tests/messaging/crm-broadcasts*.sql.spec.ts`, `developOnly`): every group and
  every reason with builders; a count equals the rows started; a tick twice in two sessions feeds
  each person once (`race.ts` helpers); a death mid tick (raise after the insert, rolled back:
  nothing fed); pause, resume and retry twice; an opt-out, a reply, a purchase and a merge between
  start and batch; two broadcasts sharing a person; a row `sending` is never cancelled; `expired`
  with attempts 0 is fed again, with attempts 1 is `maybe`; the 12 `renewal_due` rows
  (`queueRenewal`) are untouched by every function; `crm_inbox_status_follow` keeps a never used
  chat closed for a broadcast row and opens it for a staff row; the backfill changes no set value;
  RLS catalogue; plans with 5,000 people.
- **HTTP** (`C/broadcasts/tests/`): off = 404 on every route and no repo call; each role (admin,
  sales, a custom role with only `broadcast.send`, one with `inbox.read` too, a teacher-based role);
  `names_hidden`; every 409; the job (off skips, the stamps, release_hold, no phone in the log).
- **Sender and webhook**: no bell for a broadcast row in both places; 131050 writes the opt-out;
  `broadcast_owned` refusal; the stop word rules per person (the guardian case of
  `e2e/tests/messaging/inbound-stop.spec.ts:41-49` gains «opted out»).
- **Browser** (desktop project; pictures to `e2e/screenshots/crm-broadcasts/`): the wizard at
  1280 and 390 px in Arabic and English with a 60-character name; the report; the stopped
  balance state; the scroll check (`scroll-areas-broadcasts.spec.ts`); the four groups end to end
  against `tools/wa-stub` with one 131049 failure and its retry.
- **wa-stub**: a new control `POST /__stub/credits { empty: boolean }` that answers every chat-line
  send with Kapso's 402 `insufficient_credits` while empty, in a new file (`control.ts` 134 and
  `state.ts` 146 lines are near the cap), plus a kapso helper for the chat line in
  `e2e/support/messaging/kapso.ts`. The spec empties it at person 3 of 8, sees the stop, refills,
  resumes, and counts each phone once in `stubSent`.

## Review focus

Sending safety first: every way a person could get two messages, every row that could be touched
by status alone, the 10-row cap, the lock order, the status trigger replacement. Then access (counts
only without inbox.read), then the screens (one list, one scroll area, the stop sentence readable).

## Tasks (build order)

### Task 1: Plan (this file), corrected to develop in the first commit.

### Task 2: DB (expand only)
- [ ] Failing: text tests `describeMigrationRules` for files 100-170; the status-follow keeps every
  line; SQL specs above (they run only in the full run).
- [ ] Files: the eight migrations, `packages/db/src/types.ts`, `e2e/support/messaging/crm-broadcasts/`
  (seed, race), the specs, `e2e/areas.json`, `rls-allow.ts` unchanged.
- [ ] End: the full run is green on the SQL specs.

### Task 3: Shared contracts and pure rules
- [ ] Failing: schema, rule and state tests; builders `packages/shared/src/testing/messaging/crm-broadcasts/`.
- [ ] Files: `packages/shared/src/messaging/chat/crm/broadcasts/` (schemas, routes, template rule,
  retry codes, outcome, window), its index and `crm/index.ts`; the event kind; both i18n files;
  `packages/shared/stryker.config.mjs`; `isBroadcastKey` and the refusal enum.
- [ ] End: unit and parity tests green; Stryker score in the PR.

### Task 4: Settings
- [ ] Failing: definition and value-group count tests. Files: §Settings. End: tests green.

### Task 5: Sender, webhook and stop words (small, outside the section)
- [ ] Failing: no bell (sender, webhook), 131050 → opt-out, `broadcast_owned`, the stop word table.
- [ ] Files: `S/pause/failure-push.ts`, `S/message.worker.ts`, `webhook.status.service.ts`,
  `S/retry-refusal/retry-refusal.ts`, `webhook.quick-reply.ts`, an opt-out repo, the sender index
  export of `PaymentHolds`. End: their tests green; the guardian e2e line added.

### Task 6: API module and job
- [ ] Failing: off, roles, routes, 409s, job tests; snapshots; `access-before.json`.
- [ ] Files: `C/broadcasts/{access,store,drafts,run,report,opt-out,feed,tests}/`,
  `api/messaging/numbers/index.ts`, `app.module.ts` (join the spread line, no new line).
- [ ] End: http tests and the route snapshots green.

### Task 7: Client core
- [ ] Failing: keys, query options, the live map, errors. Files:
  `packages/client-core/src/messaging/templates/crm/broadcasts/`, two barrels, timeouts, the live
  glue. End: tests green.

### Task 8: Web
- [ ] Failing: `StepBar` and `megaphone` in web-kit with showcases; list, wizard steps, report,
  off page, nav counts, `ADMIN_PAGES`, the panel switch.
- [ ] End: web tests green; browser specs and pictures in the full run; the three design reviews.

### Task 9: Phone
- [ ] Failing: access hook, row rule, list, wizard, report, the sheet switch, the fake backend.
- [ ] End: mobile tests green; native-changes output; the three design reviews.

### Task 10: Ship
- [ ] `e2e/areas.json`, folder cap, guards, the full run green, PR body, the notes folder and the
  brief deleted.

## Choices the owner may change

1. Marketing templates on the chat line only; no utility template in a broadcast.
2. The daily cap is a setting, 500, over all broadcasts in the academy's day.
3. Messages leave between 10:00 and 21:00 academy time (two settings); a broadcast waits and
   goes on by itself the next morning.
4. Failed broadcast messages ring nobody; the report holds them with Meta's reason. The one bell
   a day for a stopped line stays.
5. The opt-out lives on each number; one number out = the person out; marketing only; for a family
   or a teacher the stop word counts only as the whole message or a reply to a broadcast; 131050
   sets it; staff with `broadcast.send` set it; lifting a person's own stop needs a confirmation.
   It is recorded even while the section is off.
6. Leads who stopped before (`follow_up_paused_by = 'lead'`) count as opted out.
7. A family gets the message on its main number, never on a child's own number.
8. «Never answered» = our message is the last and older than N days (2); «said they will
   subscribe» = the student and lead statuses plus an unpaid package; a tag is its own group.
9. Running = lessons left, a paused course, or a future lesson.
10. Phone gets the whole flow in three steps, in «المزيد» of the admin tree; web in the admin tree;
    without `inbox.read` counts only.
11. The message shows in the person's chat like any other template message, marked automatic.
12. At most 10 broadcast messages in flight; a staff reply waits 16 s at most.
13. A test message to your own number is required before each start.
14. A person in another live broadcast, or sent one in the last 7 days, is left out.
15. A broadcast row does not open a closed, never used chat; a reply does.
16. A gap of 30 minutes in sending (worker down, section off) stops the broadcast until someone
    resumes it.
17. A failed message is retried at most twice, and a 131049 only after 24 hours.

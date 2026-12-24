# Map: the outgoing message queue (for phase 6, Broadcasts)

Read from develop at 0412b9fdff. Read only; nothing was run. Path short names:
- `M` = apps/api/src/modules/messaging, `WA` = M/whatsapp, `S` = WA/sender
- `MIG` = packages/db/supabase/migrations, `SH` = packages/shared/src/messaging

The queue is the `messages` table itself. There is no other queue (S/sender.repo.ts:22).
Phase 5 changes follow-ups, numbers/crm and its own migrations. It does not touch the sender, the gate or the webhook
(diff of both phase 5 branches against develop).

## 1. How a template message is enqueued
There is no single function. Two shared ones exist, and some places insert on their own.

| Path | Function | Rows |
|---|---|---|
| Staff sends a template from a chat | `ThreadSendService.template` (M/inbox/send/thread-send.service.ts:113-141) → `Outbox.queue` (M/inbox/send/outbox.ts:46-69) | one |
| Jobs (reminders, follow-ups) | `queuedRow` (M/reminders/queued-row.ts:34-49) → `queueMessages` (M/reminders/reminders.repo.ts:43-51) | many |
| Renewals | own upsert, apps/api/src/modules/finance/subscriptions/alerts/alerts.repo.ts:126-145 | many |
| Booking functions | insert in SQL, e.g. MIG/20261219000700_course_start_back.sql:271 | one |

- All write `direction='outbound'`, `status='queued'`, and upsert on `dedup_key` with «do nothing» on conflict.
- `Outbox.queue` fields: phone_e164, lead_id, guardian_id, created_by, sent_by_teacher_id, dedup_key, template_key,
  template_params, lesson_id, `line` (thread-send.service.ts:132-140). It does not set `scheduled_for`.
- `queuedRow` fields: phone, guardian, lead, lesson, template_key, template_params, dedup_key, `scheduled_for = now`,
  `expires_at` (queued-row.ts:7-19). It has **no `line` and no `created_by`**.
- The line stamp is `templateStamp(template)`: `{ line: 'chat' }` for a chat-line template while the chat line is
  configured, else nothing (S/send-line.ts:39-44).
- The staff path first checks: template approved, no document header, all params filled and short enough
  (thread-send.service.ts:124-128; M/inbox/send/template-params.ts:16-21).
- After the insert, the sender is woken: `sender.kick({ lane })` (outbox.ts:62). `wakeOn` / `wakeSender` wakes only the
  **main** lane (S/wake/sender-wake.registrar.ts:17).
- For phase 6: reuse `queueMessages` for the bulk upsert, add `...templateStamp(template)`, `scheduled_for` and
  `expires_at`, then kick the chat lane.

## 2. Picking order, and what 1,000 marketing rows would do
- Two lanes, each with its own 30 s timer and one run at a time: `chat` = rows stamped `line='chat'`; `main` = all other
  rows (S/drain/lanes.ts:13-16; S/drain/lane-tickers.ts:14-26; S/sender-timing.ts:2).
- One pass reads at most 50 rows (S/message.sender.ts:24, 107) and does not read more after them. A kick during a run
  adds exactly one more pass (S/message.sender.ts:66-72).
- Order: `scheduled_for` ascending with **null first**, then `created_at` (S/sender.repo.ts:81). No priority column.
- A row is read only when: queued, outbound, `scheduled_for` and `next_attempt_at` reached, text or an approved template,
  not handed to the phone app, not the calls line, on the allow-list if one is set (S/sender.repo.ts:67-80).

**Staff chat reply.** It has no `scheduled_for`, so it sorts first in the next pass.
- It still waits for the pass that is running: up to 50 rows. One Kapso send took 1.6 s when measured (docs/42
  section 1), so 50 rows take about 80 s. That is the delay per reply while a broadcast is draining.
- If the broadcast rows also have `scheduled_for = null`, the order is `created_at`: a reply waits behind **all** older
  broadcast rows. 1,000 rows at 1.6 s is about 27 minutes (computed, not measured).

**Lesson reminder.** Reminders use the notifications line, so they are in the main lane.
- Broadcast rows stamped `line='chat'` never touch them.
- **Unstamped** broadcast rows go to the main lane and fill its 50-row batches. Reminders have `scheduled_for = now`, so
  they sort behind older broadcast rows and wait until those are drained. A reminder whose `expires_at` (the lesson start,
  M/reminders/plan/reminders.plan.ts:87) falls inside that wait fails as `expired` and never goes out.

- For phase 6: keep the broadcast's own list in `broadcast_recipients` and put only a few rows at a time in `messages`
  (for example 10: a reply then waits about 16 s at most). Always stamp the line. Always set `scheduled_for`.

## 3. What limits the pace, per line
| Line | Limit in code |
|---|---|
| Chat (kapso) | one row at a time; no cap per minute, per day or per Meta tier |
| Notifications (crm) | one row at a time; on 429 the lane waits for Retry-After, try not counted (WA/drivers/crm/crm-plan.ts:41-46) |
| Notifications on meta or kapso | may send up to `MESSAGE_SENDER_CONCURRENCY` rows at once, default 1, max 8 (S/drain/pooled.ts:5-21) |
| Evolution | gap per phone and a daily cap; rows move to later (S/pace/evolution-pace.ts:58-68) |

- The chat line is never pooled. The main and chat passes share one lock per line (S/drain/lane-locks.ts:9-19;
  S/drain/drain-lanes.ts:102).
- docs/77 section 8 says «with a daily cap». **That cap does not exist for the chat line.** Phase 6 must build it.
- Meta's messaging tier is not read anywhere. `quality_rating` is only shown on number checks
  (WA/lines/lines.check.ts:19; M/numbers/meta-apps/check/meta-graph.ts:11). Nothing stops sending on it.
- An example of a cap in the database: meeting invites, 100 a day per creator, under an advisory lock
  (MIG/20261012000414_meeting_invite_caps.sql:33-61).

## 4. What happens on each refusal
The decision is `failurePlan` (S/send-plan.ts:72-89). The code kept in the row comes from `errorCode` (:44-51).

### 4a. 402 insufficient credits (Kapso)
- Kapso's 402 with `insufficient_credits` or `service_credits_exhausted` becomes Meta's 131042
  (WA/drivers/meta/graph-errors.ts:51-54, 73-76, 94-98). Other 402 codes do not: they retry and then fail as `http_402`.
- The row stays `queued`, `error_code='wa_payment_hold'`, try not counted. Wait: time already waited + 30 min, at most
  6 h (S/hold/payment-hold.ts:71-83).
- It stops **48 h** after `scheduled_for` (else `created_at`) and fails as `131042` (payment-hold.ts:16-17, 52-54), or at
  `expires_at` if that is earlier (:60-63). facts.md says 24 h. The code says 48 h.
- The first refused row is the probe. The lane's other **templates** are deferred in one write; staff texts are not
  (S/hold/lane-hold.ts:64-73; S/hold/payment-holds.ts:18-53). So held rows do not block chat replies: they are not read.
- The hold covers **every** template on the chat line, so staff templates (welcome, reopen) also wait.
- When any row on the line is sent, even one staff text, **all** deferred rows become due at once
  (S/message.worker.ts:79; lane-hold.ts:76-86).
- One admin push per line per day (payment-hold.ts:86-94).
- The hold lives in memory. After a worker restart, deferred rows wait for their own `next_attempt_at`
  (S/hold/line-holds.ts:22-56).
- A row whose `expires_at` comes before the hold's end is not deferred. It is tried once, refused, and stops the lane for
  that pass (lane-hold.ts:32-45). So the feeder must stop at the first `wa_payment_hold`, not rely on the hold.

### 4b. Expired token
- Meta 190, 10, 200 (SH/wa.ts:82-86), or Kapso 401/403 without a Meta code (graph-errors.ts:66-87).
- The row stays queued, `error_code` = `190` (or `10`, `200`, `kapso_auth`, `crm_auth`), next try in 15 min, try not
  counted (S/send-plan.ts:26, 104-107). The lane stops for the rest of that pass; one push a day
  (S/pause/pause-plan.ts:30-36; S/message.job.ts:67-71).
- There is **no time limit**. A row without `expires_at` waits for ever and goes out when the token is fixed.

### 4c. Disabled template
- Known in our registry (`message_templates.status` is not `approved`): `due()` never reads the row. It stays `queued`
  with no error and no push (S/sender.repo.ts:58-74). The sender's copy of the list is up to 60 s old
  (WA/templates/gate/template-gate.repo.ts:10).
- Not known yet, the provider refuses: 132015 paused, 132016 disabled, 132001 missing. The row fails at once with that
  code. The lane does **not** pause, so every remaining row is tried and fails too (pause-plan.ts:12-37).
- 132001 marks the template `missing` (WA/templates/check/template-missing.ts:67-99). 132015 and 132016 change nothing.
- No template-status webhook is handled (search for `message_template_status` finds nothing). Status changes by
  a sync (worker boot, the admin's health button, saving a line: WA/templates/sync/template-verifier.ts:32-38) or by an
  admin route (section 9).

### 4d. Meta's per-person marketing limit, and other marketing codes
Names in packages/catalog/src/integrations/wa-errors.ts:4-44. Retry lists in SH/wa.ts:61-72 and 117-143. The last column is
what the web and phone screens offer (`canRetryCode`). The API's retry route does **not** check it (retry-refusal.ts:44-50).

| Code | Meaning | What we do | Retry button shown |
|---|---|---|---|
| 131049 | per-person marketing limit | fails at once, code kept | yes |
| 131050 | person turned marketing off | fails at once, code kept | no |
| 131026 | not reachable on WhatsApp | fails at once, code kept | no |
| 131048, 130429, 131056, 80007, 4 | throttling (131048 = spam limit) | up to 6 tries: 1, 5, 25 min, then 1 h | yes |
| 131031, 368 | account locked, policy block | fails at once; lane does not pause | no |

- The code is in `error_code` and the text in `error_text`, whether Meta says it in the answer (send-plan.ts:92) or later
  by webhook, read from `errors[0].code` (M/webhook/parse/webhook.parse.ts:96; M/webhook/status/webhook.status.ts:47-49).
  A webhook without a code is stored as `unknown`.
- **Retry clears both** (WA/messages/messages.repo.ts:47-60). Copy the code to the recipient row before a retry.
- Every failed row sends its own `reminder_failed` push to every admin (S/message.worker.ts:96-98;
  S/pause/failure-push.ts:6-18; M/webhook/status/webhook.status.service.ts:60-78). 150 failures = 150 pushes per admin.

### 4e. Provider down
- 5xx without a code, or refused connection: `wa_line_down`, lane held 1 to 30 min (S/hold/line-down.ts).
- Timeout, dropped connection, 502, 504, or a 2xx without a message id: failed as `uncertain`, not resent
  (send-plan.ts:75; WA/drivers/transport-info.ts:11-32; graph-errors.ts:139-144).

## 5. The process dies after the provider accepted, before we saved
- Before the call, the claim writes `attempts + 1`, `error_code='sending'` and a 2 min lease in `next_attempt_at`
  (S/sender.repo.ts:92-112; S/send-plan.ts:18-20).
- After the lease, the next pass sees `sending` and marks the row failed `uncertain`. It does **not** send again
  (S/message.worker.ts:63-64; S/message.job.ts:51-61).
- One exception in the label: expiry is checked **before** the `sending` mark (message.worker.ts:58-64;
  S/send-stale.ts:103-111). If `expires_at` passed meanwhile, the row ends `expired`, although it may have gone out.
- If only our save failed, it is tried again after 0.5 s and 2 s (S/pass/record-sent.ts:15-28). A normal stop waits up to
  20 s for the row in hand (S/message.sender.ts:61-64; apps/api/src/common/jobs/shutdown/stop-within.ts:4).
- **Can it go out twice?** Not by the sender. Yes by a person: retry on an `uncertain` row is blocked only on the CRM line,
  for 10 min (S/retry-refusal/retry-refusal.ts:14, 38-42). On the chat line nothing blocks it.
- On the chat line, a later status webhook has a message id we do not know. The message is read from Kapso and stored as
  a **second outbound row** (M/webhook/external/external.store.ts:47-75). The first row stays `uncertain`. The attach step
  only takes staff rows with `app_send_until` set (M/webhook/external/manual-echo/manual-echo.repo.ts:38-50).
- For phase 6: count `uncertain`, and `expired` with attempts > 0, as «may have gone out». Never put them in a bulk retry.

## 6. What the columns are for
| Column | Use | Evidence |
|---|---|---|
| `dedup_key` | unique; a second insert does nothing | MIG/20261001000072_messages.sql:24 |
| `scheduled_for` | not before this time; also the sort key and the start of the 48 h hold | sender.repo.ts:72, 81; payment-hold.ts:42 |
| `next_attempt_at` | next try after backoff or hold; the lease while claimed | sender.repo.ts:73, 101 |
| `expires_at` | after it the row is never sent: failed `expired`, no push; null = no limit | MIG/20261001000142_messaging.sql:12-13; SH/templates/templates.ts:141-147 |
| `app_send_until` | staff tapped «send from WhatsApp»; the platform never sends that row | S/sender.due.ts:73-74; sender.repo.ts:108 |

- For phase 6: use a key made of the broadcast id and the contact id, and never reuse it. Set `expires_at` to the end of
  the offer or of the sending day.

## 7. Which process sends, and what stops two workers
- `APP_ROLE` = `api`, `worker` or `all` (apps/api/src/config/role/app-role.ts:3-31). The sender runs in `worker` and `all`
  (S/message.sender.ts:40). An api copy forwards its kick to the worker
  (apps/api/src/config/role/background-job/background-job.ts:62-90).
- Wall 1: one worker holds the lease in the database. 15 s, renewed every 5 s (docs/09-deployment.md «Worker handover»;
  apps/api/src/modules/platform/worker-lease/worker-lease.repo.ts:15-18). Jobs start only while it is held
  (apps/api/src/config/role/background-job/job-gate.ts:25-56).
- Wall 2: one run per lane and one lock per line in the process (section 3).
- Wall 3, the real one: the claim is `update … where id, status='queued', attempts = n`. Only one worker gets the row
  (S/sender.repo.ts:102-111).
- For phase 6: a feeder job uses `@BackgroundJob`, and still needs its own compare-and-set per recipient. docs/09 says a
  run can overlap the next worker's first pass.

## 8. How a queued template with a null line picks its line
- Legacy mode: from the template's registry row, not from the message. `chat` if the template is on chat and chat is
  configured, else `notifications` (S/send-line.ts:14-29).
- Module mode (`comms_source='module'`): rule number → template's number → role default → role's other numbers; the first
  one that is enabled, can send and has the template approved (SH/numbers/routing.ts:43-62). None: the row waits.
- The claim then writes `line` (and `number_id`) (S/message.job.ts:102-138).
- So the stamp decides the **lane**, and the template decides the **number**. In module mode a chat template may leave from
  another chat number if that number is enabled and has the template approved.

## 9. What holds the 12 renewal_due rows
- Only one thing: the template `renewal_due` is not approved, so `due()` does not read them. Nothing on the rows holds them.
- They have no `expires_at` (alerts.repo.ts:126-145). `renewal_due` never expires by itself
  (SH/templates/templates.ts:139). They would go out at any age.
- What could release them:
  1. A template sync that finds it approved. The boot check runs at **every worker start** and updates every row of the
     line (template-verifier.ts:60-63, 87-97; WA/templates/sync/template-line-sync.ts:65-72, 109-111). Its registry line is
     notifications (MIG/20261012000340_template_lines.sql:17-33), where a CRM sync copies the CRM's status
     (WA/templates/names/template-waba-match.ts:64-68).
  2. The admin's routes to submit it, move its line or set its CRM status
     (WA/templates/catalog/template-edits.controller.ts:41-59, 71-79; a move also syncs the new line).
  3. In module mode, an approval on **any** number (WA/numbers/route.repo.ts:36-43). A number sync writes every key
     (WA/templates/sync/template-number-sync.ts:109-122).
- What would change them without sending: automatic messages turned OFF marks them failed `auto_off`
  (S/sender.due.ts:82-96); closing the renewal task marks them `stale` (alerts.repo.ts:102-110).
- They are inside `GET /messages/gate` → `queued` (WA/gate/send-gate.ts:64-72). Do not show that number as broadcast work.
- For phase 6: select by broadcast id or own message ids, never by `status='queued'`. Add no code that writes
  `message_templates` or `message_template_numbers`. If a template check is needed, sync `line: 'chat'` only.

## 10. Switches and the allowed-recipients list
- `settings.messaging_enabled`: yes, it gates every send. Read uncached before **every row**; an error counts as OFF
  (WA/gate/send-gate.ts:34-41; S/drain/drain-lanes.ts:45-63). OFF: rows wait, nothing fails.
- When it is turned ON again, waiting rows go out at once unless `expires_at` has passed.
- `settings.auto_messages_enabled`: only the listed automatic keys with `created_by` null (S/send-stale.ts:122-150). A
  broadcast template is not in that list, so this switch does not stop it.
- `WA_ALLOWED_RECIPIENTS` (env): rows to other phones are never read (S/sender.repo.ts:26-28, 80), checked again at the
  claim and at the call (S/message.dispatch.ts:69-71; WA/whatsapp.client.ts:133). Those rows stay queued.
- `crm_broadcasts_enabled` is unknown to the sender. OFF must stop the feeder; rows already in `messages` still go out.

## 11. Cancelling a queued row
- There is no cancel route and no `cancelled` status. Today's safe model is `ReopenCancelRepo.cancelQueued`: one update to
  `failed` with its own code, where `status='queued'` and `error_code` is null or not `sending`
  (S/window/manual-send/reopen-cancel.repo.ts:7, 45-62). It returns the ids it changed. `restore` puts them back (:65-75).
- A row marked `sending` may be on its way. If its status is changed then, the later «sent» write matches nothing
  (S/sender.repo.ts:115-127) and the row wrongly says failed.
- `dropCancelled` deletes reminders (M/reminders/reminders.repo.ts:104-125). A delete frees the `dedup_key`, so the same
  message could be queued again. Do not copy it.
- `retry-refusal.ts:44-50` knows no new cancel code: staff could press retry on a cancelled bubble and send it. Setting
  `expires_at = now()` in the same update makes the retry answer `expired` (retry-refusal.ts:24-31). The bubble still offers
  the wa.me link (WA/messages/message.mapper.ts:56-58, 71-72).
- For phase 6: stop the feeder first, then this update by the broadcast's own message ids, then report rows still `sending`
  as in flight. With small batches, almost everything is cancelled in `broadcast_recipients` and never enters `messages`.

## 12. The webhook that writes statuses back
- The row is found by `wa_message_id` and updated by compare-and-set (M/webhook/shared/webhook.repo.ts:85-108).
- It only moves forward: queued < sent < delivered < read. `failed` wins over all but read. A failed row never moves
  (M/webhook/status/webhook.status.ts:10-29). It also fills `wa_pricing_category` (:55-56).
- A late failure with an outage or throttling code puts the row back to `queued` (M/webhook/status/status-retry.ts:41-61).
  So `sent → queued → sent` is possible: compute the report from the rows, do not add to counters.

## 13. What an insert into messages does besides queueing
- It creates the conversation and contact (MIG/20261222000110_crm_conversation_ensure.sql:137-159) and updates the chat list, under a lock per phone
  held until commit (MIG/20261229000620_thread_summary_ticks.sql:38, 126). Insert in small batches, not 1,000 in one transaction.
- The bubble shows in the chat from the insert, not from the send. Rows for a scheduled broadcast must not be inserted early.
- With `created_by` set, a chat in `pending` becomes `open` (MIG/20261227000110_inbox_status.sql:28-50). With null, it does not, and
  the bubble reads as automatic (message.mapper.ts:66-68).
- A sent row updates the lead's `last_outbound_at` (WA/messages/delivered.ts:8-15).

## 14. messaging-jobs
It holds two jobs, `family-push` and `lesson-attend`. Both send app pushes only; neither one reads or writes `messages`
(M/messaging-jobs/lesson-attend/lesson-attend.repo.ts:18; M/messaging-jobs/family-push/family-push.repo.ts:23).

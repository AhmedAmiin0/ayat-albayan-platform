# 77 · The CRM inside the platform: build plan (phase 7, automations)

> Executors: build task by task, test first (rule 14). Read docs/77 §4, §5, §8, §9, §11,
> `docs/77-crm-campaigns-plan.md` (rules 1, 2, 4, 6, 8 are reused here by number), the foundation
> lane `lane/crm-base` and the board `docs/design/crm/Automation.dc.html` (layout only). Code
> references as in the campaigns plan (`api/`, `C/` = `api/messaging/numbers/crm/`, `S/`, `web/`,
> `phone/`, `mig/`, `shared/`, `cc/`). **(new)** = this plan creates it; **(base)** =
> `lane/crm-base`; **(p5)** = phase 5 (`origin/feat/crm-deals`, which holds
> `feat/crm-pipeline-checked`); **(camp)** = the campaigns plan.

**Goal:** «الأتمتة» behind `crm_automations_enabled` (exists, off): a published list of steps starts
for one person on a tag, a message, a stage or a time, waits, checks and sends through the
foundation's slow lane, and ends the moment the person or a staff member writes or the person stops.

## Left out

- A canvas, loops, jumps back, steps that call outside systems or the AI.
- Instagram and Messenger sends (no advertisement there); WhatsApp only.
- Editing on the phone: the phone lists, switches, tests and reads the log.
- Switching the old CRM's automations on: they are imported off (Task 11); the owner turns each on
  after the check of docs/77 §9.

## What it stands on (confirm on develop before Task 3)

- **(base), pushed** (`origin/lane/crm-base` `084cdc3c87`): `message_opt_outs`,
  `messages.send_lane`, `origin_kind` (`automation` is allowed), `origin_id`, `quiet_import()`
  (`mig/20261231000400_quiet_import.sql`).
- **(base), not pushed yet:** `queueChatMessage({ contactId, sender, content, lane, origin,
  dedupKey, expiresAt })` → `{ messageId, already }` or `window_closed`, `opted_out`, `no_number`,
  `number_not_direct`, `template_not_ready`; `beforeSend`. Pushed: `MarketingAllowed.allowed({
  addresses })` (`apps/api/src/common/marketing/`). Every send of this plan passes `lane: 'slow'`
  (`send_lane 'slow'`). Task 5 waits for them.
- **(p5):** `lead.status_changed { lead_id, from, to }` from `crm_pipeline_lead_event()` (trigger
  `leads_pipeline_event`, `mig/20261230000110_lead_status_event.sql`), sent only while
  `crm_pipeline_on()`; `FollowUpTiming.read()` (`api/messaging/follow-ups/follow-up-timing.ts`),
  null while automatic messages or the `follow_up_slots` rule are off. Without phase 5 on develop,
  Task 5 makes that reader the same way out of `follow-ups.job.ts:75-101`.
- **(camp):** the audience schema, `crm_broadcast_audience` and `rest-hours.ts`. Without the
  campaigns plan's Task 2, the `schedule` start is refused (422 `not_ready`).
- On develop: `contact.tag_added` from `crm_contacts_tag_one`
  (`mig/20261229000160_contact_writes.sql: 46-63`); listeners register in `onModuleInit`
  (`C/inbox/notes/inbox-mention.listener.ts:26-28`).

## The known fault: event ids (checked; not repaired on develop, base or deals)

develop parks at once every outbox row whose id is not an RFC 9562 uuid: the envelope has `id:
z.uuid()` (`shared/schemas/events/events.schemas.ts:5`) and `deliver()` parks a row that does not
parse (`apps/api/src/common/infra/domain-events/outbox/event-transport.outbox.adapter.ts:111-113`).
Five producers cast a raw `md5(...)::uuid`, which passes about 1 time in 8: `contact.tag_added`
(`mig/20261229000160_contact_writes.sql:61`), `contact.import_finished` (`20261229000170:267`),
`conversation.status_changed` on a snooze wake and `conversation.assigned` on auto-assign
(`20261227000140:164,210`), `lesson_ring.updated` (`20261226000110:72`). `domain_event_id(p_key)`
(`mig/20261218000250_lesson_room_events.sql:23-30`) sets the version and variant bits. Task 2
repairs all five; if develop has repaired them by then, Task 2 only adds its test.

## Decided rules, with the reason

1. **Starts.** `tag_added` (one tag), `message` (`first_ever`, `has_word` with up to 10 words,
   `any`), `stage_changed` (to one lead status; to one deal stage once p5 Part B is there),
   `schedule` (weekdays and an hour in the academy's zone, with a campaign audience, at most 200
   people a firing). Reason: the four of docs/77 §8.
2. **Who may be in a run:** the campaigns plan rule 4. Never teachers, staff, job applicants, the
   academy's own numbers, a student's own number; families only when the automation's
   `include_families` is ticked (the address is the campaigns rule 4 one: the guardian's primary
   number without `student_id`); a lead whose follow-ups staff paused (`leads.follow_up_paused`
   true) gets nothing. A start from an excluded person writes no run.
3. **Tags written by an import start nothing.** `contact_tags` gets `via text not null default
   'person' check in ('person','import','automation')` and `via_run uuid` **(new)**;
   `crm_contacts_import_apply` (newest body, `mig/20261229000170_contact_import_apply.sql:117`)
   marks its tags `import` in its own transaction; a tag step marks `automation` and its run. The
   start reads the row: `import` starts nothing; `automation` starts at `depth + 1` of `via_run`.
   Reason: a CSV must not message old leads; the cause is exact, not a time window.
4. **Steps.** `wait` (5 minutes to 30 days, or until an hour in the person's zone, counted as up to
   24 hours), `send` (template, text, or text with up to 3 buttons), `condition` (has tag, field
   equals, stage is, still a new client, answered since the start) with `yes` and `no` lists, `tag`
   (add or remove), `assign` (a person, or `turn`: `pickByTurn` over the available people of
   `crm_inbox_turns()`, as the inbox's auto-assign does, `C/inbox/jobs/assign-plan.ts:13-20`),
   `end`. At most 20 steps, 3 levels, no jump back: a tree in one zod schema. `assign` acts on the
   contact's newest WhatsApp conversation; none = outcome `skipped`.
5. **Templates and values:** the campaigns plan rules 1 and 2 (not `AUTOMATIC_KEYS`, not
   code-bound, approved on the sending number; values `first_name` or `text` without a digit). Any
   category; a marketing one also obeys the 7-day gap (campaigns rule 6).
6. **Publishing checks**, each 422 with the step's key and name: a text or buttons step that can
   fall outside 24 hours `text_outside_window` (allowed only when the start is `message` and every
   path's waits before it add up to 23 hours or less); a template not approved on the number
   `template_not_ready`; a tag step that adds the start's own tag `adds_own_start`; over 20 steps
   or 3 levels `too_big`. One pure `publishProblems(draft, facts)` in shared; the API calls it, and
   the job asks `queueChatMessage` (which answers `window_closed`), never a second copy.
7. **A published version never changes** (a trigger refuses update and delete); a run keeps its
   version.
8. **Limits.** Once per person per automation by default; at most 3 automation messages a person
   a day over all automations (academy day, `academyDayStart`), over it the step waits for the next
   day's 08:00; 200 starts an hour per automation, then it stops itself (`stopped`,
   `too_many_starts`) and the job rings the admins once (push `automation_stopped` **(new)**); a
   schedule firing of more than 200 people stops it the same way; depth 3 is the last (a fourth
   level starts nothing). Test runs count in none of these.
9. **Advertising.** Every automation message is advertising: `MarketingAllowed.allowed` when the
   step is planned and again in `beforeSend`; rest hours 23:00–08:00 in the person's zone (campaigns
   rule 8) move a send to 08:00.
10. **A run ends** (`ended`, `end_reason`) when: the person writes (`replied`; not the message that
    started it), a staff member writes in that chat (`staff_wrote`), the person stops (`stopped`),
    the contact gets a guardian without the tick (`became_family`), staff paused the follow-ups
    (`paused_by_staff`), the follow-ups job would write to the same lead (`follow_ups_active`),
    staff press «أوقف الأتمتة لهذا العميل» (`staff_stop`), the automation is switched off
    (`turned_off`), the section is (`section_off`), the window closed for a text
    (`window_closed`), the contact was merged into one that already runs it (`merged`) or is gone
    before the merge listener moved the run (`contact_gone`). Checked
    when a step is claimed and again in `beforeSend` (a drop); `replied` is also written at once by
    the `message.received` listener.
11. **Nobody twice.** A start is `unique (automation_id, event_key)`; one open run per automation
    and contact; a done step is `primary key (run_id, step_key)`; a send's `dedupKey` is
    `'automation:<run>:<step_key>'`, so a crash between the send and the step note sends nothing
    twice (`already` is true, the step is noted). A row with an unknown end is never sent again.
12. **Claiming.** `for update skip locked`, a 2-minute lease, compare and set on `version`. Locks:
    only `crm_automation_set` and `crm_automation_off_all` lock automation rows, and then their
    runs; every other function locks runs only, in id order. The 200-an-hour stop is made by the
    job (a count on `(automation_id, started_at)`), so no start waits on a hot automation row.
13. **The follow-ups job.** While `FollowUpTiming.read()` is not null, an automation whose start is
    `stage_changed` to `interested_no_slot` or `no_reply` (`FOLLOW_UP_STATUSES`,
    `shared/messaging/lesson/timing/timing.ts:14`), or a `schedule` whose audience can include new
    clients, cannot be switched on (409 `follow_ups_active`); after that, rule 10's
    `follow_ups_active` ends any run whose lead the job would write to.
14. **Actor.** A tag removal or an assignment by an automation is written with the profile that last
    switched it on (`crm_automations.on_by`, a uuid without FK); a disabled or removed `on_by`
    stops the automation (`actor_gone`) instead. Reason: `conversation.assigned.by_id` and
    `contact.tag_removed.by_id` are required uuids (`events.schemas.ts:26,33`).
15. **Who.** `automation.manage` and the admin base role, checked in the service and in SQL
    (`crm_inbox_scope(p_viewer, null).base`, `crm_inbox_holds(role, 'automation.manage')`); the
    log shows names only with `inbox.read`. «أوقف الأتمتة لهذا العميل» needs `inbox.send` and the
    section on. Teachers never see an automation, a run or its reason.
16. **Test run.** On a contact whose WhatsApp address is the phone of an active staff profile (role
    not guardian or student, not disabled); else 409 `not_team`. `is_test`, `event_key
    'test:<uuid>'`, every wait 30 s, rest hours kept, real sends to that phone only.
17. **Switch off.** `beforeSend` drops automation rows at once and starts write nothing; the job's
    next pass calls `crm_automation_off_all('section_off')`: every `on` automation → `off`, every
    open run ends. An off that was on again before that pass is still seen: the job reads the
    newest `crm_section` audit rows for `automations` since its last pass (`audit_log`, written by
    `CrmSectionsService.save`). The sections service is not changed. On again starts nothing until
    an automation is switched on.

## Data (migrations: the first free numbers after develop's newest)

File rules as in the campaigns plan (lock timeout, rollback header, revokes, `search_path`).

- `…_event_ids.sql` (Task 2): the five functions from their newest bodies with only the id
  changed to `domain_event_id('<same key text>')`; the auto-assign key gains the assignment time.
- `…_automation_tables.sql` **(new)**:
  - `crm_automations (id uuid pk, name text 1–80, state text check in ('off','on','stopped') default
    'off', stop_reason text, live_version uuid, draft jsonb not null, sender_key uuid → wa_numbers,
    once boolean not null default true, include_families boolean not null default false, on_by uuid,
    imported boolean not null default false, created_by, created_at,
    updated_at, version int not null default 1)`; `stop_reason` iff stopped; `on` needs
    `live_version` and `on_by`.
  - `crm_automation_versions (id uuid pk, automation_id → crm_automations on delete cascade, no int,
    trigger_kind text check in (4 kinds), trigger jsonb, steps jsonb, published_by, published_at)`;
    `unique (automation_id, no)`; index `(trigger_kind, automation_id)`; trigger
    `crm_automation_versions_frozen` raises on update or delete.
  - `crm_automation_runs (id uuid pk, automation_id, version_id, contact_id uuid not null (no FK: a
    merge deletes a contact; the merge listener moves runs), event_key text not null, state text
    check in ('waiting','working','done','ended','failed'), end_reason text, next_step text, due_at,
    lease_until, depth int check 1–3, cause_run_id uuid, is_test boolean not null default false,
    once boolean not null, started_at, updated_at, version int not null default 1)`; `unique
    (automation_id, event_key)`; unique `(automation_id, contact_id) where state in
    ('waiting','working')`; unique `(automation_id, contact_id) where once and not is_test`; indexes
    `(due_at) where state = 'waiting'`, `(lease_until) where state = 'working'`, `(contact_id,
    state)`, `(automation_id, started_at)`.
  - `crm_automation_steps (run_id → runs on delete cascade, step_key text, outcome text, message_id
    uuid, done_at, primary key (run_id, step_key))`.
  - `contact_tags.via`, `contact_tags.via_run` (rule 3).
  - RLS on, no policy, revoke from `anon, authenticated`; reads through `service_role` RPCs.
- `…_automation_start.sql`: `crm_automation_start(p_kind text, p_event_key text, p_contact uuid,
  p_facts jsonb) returns jsonb` and `crm_automation_start_many(p_automation uuid, p_firing text,
  p_contacts uuid[]) returns jsonb` (event key `p_firing || ':' || contact`) **(new)**: match live
  versions of `on` automations by `trigger_kind` and `p_facts` (`{ tag_id }`, `{ words, first_ever
  }`, `{ to }`), apply rules 2, 3 and 8 (a tag row already gone starts nothing), insert runs `on
  conflict do nothing`, lock nothing else. Off: writes nothing. `crm_contacts_import_apply` from its
  newest body plus the `via` update.
- `…_automation_runs.sql` **(new)**: `crm_automation_claim(p_limit int, p_now timestamptz)` returns
  `(run_id, automation_id, version_id, contact_id, next_step, depth, is_test, started_at, version)`;
  `crm_automation_facts(p_runs uuid[])` returns per run the contact's tags, field values, stage,
  guardian, last inbound, a staff message since the start, an open stop, today's automation
  messages, the zone, `follow_up_paused` and the lead status; `crm_automation_advance(p_run,
  p_version, p_step jsonb) returns boolean` (`p_step`: `{ step_key, outcome, message_id?,
  next_step?, due_at?, end_reason? }`; the step row and the run in one transaction);
  `crm_automation_tag(p_run, p_contact, p_tag, p_op)` (tag through `crm_contacts_tag_one` or
  `crm_contacts_untag` with `on_by`, `via` set, the step row, one transaction);
  `crm_automation_end(p_contact, p_reason, p_before timestamptz)`; `crm_automation_set(p_id,
  p_actor, p_from, p_to, p_version, p_reason)`; `crm_automation_off_all(p_reason)`;
  `crm_automation_merge(p_kept, p_merged)` (moves open runs and `once` rows; a clash ends the moved
  run `merged`). All audited where a person acts.
- `…_message_received.sql`: trigger `messages_received_event` **(new)** `after insert on messages
  for each row when (new.direction = 'inbound')`; its whole body sits in one block that turns any
  error into a warning (as `mig/20261227000110_inbox_status.sql:28-49`), checks included. It
  returns at once for a reaction, edit or revoke
  marker (`message_is_reaction(new.interactive_payload)`, as `mig/20261227000110_inbox_status.sql:
  30-31`), a row older than one day, `quiet_import()`, the academy's own numbers, or while no reader
  is on (`crm_automations_on() or crm_api_on()` **(new)**, written like phase 5's
  `crm_pipeline_on()`); then, in a block that turns any error into a warning, only
  `enqueue_domain_event('message.received', {message_id, conversation_id},
  domain_event_id('message.received:' || new.id))`. No lock, no other row. `create trigger` takes a
  short SHARE ROW EXCLUSIVE lock: `lock_timeout` 5 s.
- `…_lead_event_wide.sql` (after p5 Part A): `crm_pipeline_lead_event()` from its newest body: the
  outbox row also while `crm_automations_on()`; the live `realtime.send` only while
  `crm_pipeline_on()`.
- `…_automation_push_kind.sql`: `automation_stopped`, alone; also in
  `packages/catalog/src/enums/messaging.ts`, the notification catalogue
  (`shared/notifications/catalogue/catalogue.other.ts`), `kind-permissions.ts`, the web paths and
  the phone's route map (`phone/core/push/notification-route/`), in Task 4.

Rollback: drop the trigger first, then the functions, the tables and the two `contact_tags`
columns' readers (the columns stay); restore `crm_pipeline_lead_event` and
`crm_contacts_import_apply` from their earlier bodies.

## Contracts (`shared/messaging/chat/crm/automations/` (new))

- `AUTOMATION_STATES`, `RUN_STATES`, `END_REASONS`, `TRIGGER_KINDS`, `STEP_KINDS`,
  `CONDITION_KINDS`, `PUBLISH_PROBLEMS`: named `z.enum`s with words; `crmAutomationRoutes`.
- `automationStepSchema`: a recursive `z.discriminatedUnion('kind', …)` of `z.strictObject`s with
  `key` (unique in the tree): `wait { minutes 5–43200 } | { until_hour 0–23 }`, `send {
  template_key, params } | { text 1–1000 } | { text, buttons 1–3 of 1–20 chars }`, `condition {
  test, yes, no }`, `tag { op, tag_id }`, `assign { to: uuid | 'turn' }`, `end`;
  `automationDraftSchema { name, trigger, steps, once, include_families, sender_key }`;
  `advanceStepSchema`; `publishProblems`.
- `message.received { message_id, conversation_id }` and `automation.updated { automation_id }`
  in the catalogue and in `apps/api/src/common/infra/domain-events/event-handlers.ts`.
- Answers `z.object`, requests `z.strictObject`; clients read state words with `.catch('off')`, so
  an unknown word shows the automation off with no switch.

## Routes (`@CrmSection('automations')`; rights in the service)

| Route                                                     | Right               | Answer and errors                                      |
| --------------------------------------------------------- | ------------------- | ------------------------------------------------------ |
| `GET /crm/automations`                                    | `automation.manage` | list, state, live version, starts today, `server_now`  |
| `POST /crm/automations`                                   | same                | 201 draft                                              |
| `GET /crm/automations/:id`                                | same                | draft, live version, problems                          |
| `PUT /crm/automations/:id/draft` `{ version, draft }`     | same                | 200; 409 `stale`                                       |
| `POST /crm/automations/:id/publish` `{ version }`         | same                | 201; 422 with the problems                             |
| `POST /crm/automations/:id/state` `{ from, to, version }` | same                | 409 `state_changed`, `follow_ups_active`, `no_version` |
| `POST /crm/automations/:id/test` `{ contact_id }`         | same                | 202; 409 `not_team`                                    |
| `GET /crm/automations/:id/runs?state=&cursor=`            | same                | 25 a page; names with `inbox.read`                     |
| `POST /crm/automations/contacts/:contactId/stop`          | `inbox.send`        | 200 `{ ended }`; audited                               |

## Jobs and events

- Listeners **(new)**, each `x.listener.ts`, safe twice, one SQL call then a kick:
  `contact.tag_added` → `crm_automation_start('tag_added', 'tag:' || event.id, …)`;
  `message.received` → `crm_automation_end(contact, 'replied', message created_at)`, then the
  `message` start with `'msg:' || message_id`; `lead.status_changed` → `'lead:' || event.id`;
  `contact.merged` → `crm_automation_merge`.
- `CrmAutomationsJob` **(new)**, `@BackgroundJob({ name: 'crm-automations', kick: 'kick' })`, a
  `TickerJob` every 30 s, `// poll: a wait ends at a time and a schedule fires at an hour`. Pass:
  gate on, else `crm_automation_off_all('section_off')` once and return; due schedules →
  `crm_automation_start_many` per automation; `crm_automation_claim(20, now)`; one
  `crm_automation_facts` read; the pure `nextAction(run, step, facts)` (rules 8–10) → send through
  `queueChatMessage`, tag through `crm_automation_tag`, assign through
  `crm_inbox_assign(p_conversation, p_profile, p_by)` (`mig/20261227000140_inbox_writes.sql:93`)
  with `on_by`, or end; then `crm_automation_advance`; the bells for stopped automations; the slow
  lane's kick.
- `beforeSend` owner `AutomationBeforeSend` **(new)**, read only: drop on a rule-10 end, wait in
  rest.
- `automation.updated` (outbox) from `crm_automation_set` and publish, for listeners only; there is
  no Realtime topic for admins alone, so the list and editor refetch on focus and after their own
  writes (no timer).

## Screens

- **Web** `web/features/crm/automations/` (new; `features/crm/` is made by the campaigns plan, or
  here if this lands first): `AutomationsPage/` (one table; «أتمتة جديدة»), `AutomationEditor/` with
  tabs «الخطوات», «سجل التشغيل», «الإعدادات» (kit `tabs`), `StepColumn/` (one column of step cards
  with the rail and «+» between them; a condition shows its «نعم» and «لا» lists indented),
  `StepPanel/` (the chosen step's form beside the column, a `Drawer` under 768 px), `RunLog/`,
  `TestDialog/`. A problem stands on its step card as a `FormAlert` line and in a list at the top
  that jumps to it. Route `web/routes/admin/(crm)/automations/{index,$id}.tsx`.
- **Phone** `phone/inbox/leads/automations/` (new): list with a switch per row (`InlineConfirm`
  before on), the test sheet, the run log (`LazyList`); route `apps/staff-mobile/app/(tabs)/more/
  automations/{index,[id]}.tsx`; row `phone/more/sections/AutomationsMoreRow/`.
- **Chat**: «أوقف الأتمتة لهذا العميل» in the contact panel (web) and the person sheet (phone), only
  when the contact has an open run.
- States: off (no request), no right, loading, error with retry, empty list, never published,
  imported (the board's note), offline (switch and test refused with the offline words), stopped.

## Words (`crm.automations.*`)

«الأتمتة» · «أتمتة جديدة» · «الخطوات» · «سجل التشغيل» · «الإعدادات» · states «متوقفة / تعمل / أوقفت
نفسها» · starts «عند إضافة وسم / عند رسالة جديدة / عند تغيّر المرحلة / في يوم وساعة» · steps «انتظر
/ أرسل رسالة / شرط / أضف وسمًا أو أزله / أسند / إنهاء» · «نعم / لا» · «ضمّ العائلات المسجلة» ·
problems «نص حر قد يصل بعد 24 ساعة من آخر رسالة للعميل؛ اختر قالبًا معتمدًا» · «القالب غير معتمد على
هذا الرقم» · «هذه الخطوة تضيف وسم البداية نفسه» · «أكثر من 20 خطوة أو 3 مستويات» · «أوقفت الأتمتة
نفسها: أكثر من 200 بداية في ساعة» · «لا تعمل مع رسائل المتابعة التلقائية لنفس العملاء؛ أوقف المتابعة
أولًا» · «أوقف الأتمتة لهذا العميل» · end reasons «ردّ العميل / كتب أحد الموظفين / طلب الإيقاف /
أصبح من العائلات / أوقف الموظفون متابعته / المتابعة التلقائية تتولاه / أوقفها موظف / أُطفئت الأتمتة
/ أُطفئ القسم / انتهت نافذة الرد / دُمجت جهة الاتصال / لم تعد جهة الاتصال موجودة».

## Tasks (in order; each test first)

1. **Plan** (this file). Done.
2. **Event ids.** `mig/…_event_ids.sql`; SQL spec `e2e/tests/messaging/crm-event-ids.sql.spec.ts`
   (new, `developOnly`): every producer's id passes `z.uuid()`; a second auto-assign of one chat is
   delivered. Needs: nothing. Commit `fix(db): give every crm event a valid id`.
3. **Shared.** The contracts, both event kinds (shared catalogue and the api's `event-handlers.ts`
   with their tests), the push kind's places, builders `anAutomation()`, `aRun()`, i18n. Failing
   first: the tree refuses 21 steps, a fourth level, an unknown kind, extra keys; `publishProblems`
   for every rule-6 case. Needs: nothing.
4. **DB.** The other migrations, `packages/db/src/types.ts`, text tests in `C/automations/tests/`
   (new), SQL specs `e2e/tests/messaging/crm-automation*.sql.spec.ts` (new, `developOnly`).
   Failing first: «Tests, SQL». Needs: 2, 3.
5. **API.** `C/automations/{list,editor,runs,test,job,listeners,send-check,store,access}/` (new;
   the folders with a controller are Nest modules; `editor` holds draft, publish and state), the
   chat stop route in `runs`. Failing first: «Tests, http» and `next-action.ts` (Stryker). Needs:
   4, `lane/crm-base`'s TypeScript part, and `packages/time/src/zone/rest-hours.ts` (the campaigns
   plan's Task 4 makes it; whichever lands first makes it, the other reuses it).
6. **Client core.** `cc/messaging/templates/crm/automations/` (new). Needs: 3.
7. **Web.** As in «Screens», nav, `ADMIN_PAGES`, the contact panel button. Design review. Needs: 6.
8. **Phone.** As in «Screens». Design review. Needs: 6.
9. **Stage start.** `…_lead_event_wide.sql` and its listener. Needs: p5 Part A on develop.
10. **Schedule start.** Needs: the campaigns plan's Tasks 2–3.
11. **Import.** `tools/migrate/src/sources/crm*.ts`: the CRM's automations as drafts, `off`,
    `imported`, free-text steps kept as text for the board's note. Needs: 4.
12. **Ship.** Browser spec `e2e/tests/messaging/crm-automations.spec.ts` (publish refused on a text
    step, a tag start sends once through `tools/wa-stub`, a reply ends the run), areas, pictures.

## Tests

- **Unit, property, mutation:** the step tree (property: no generated tree with a jump back or a
  fourth level passes); `publishProblems`; `nextAction` for every end reason and limit; Stryker on
  `publish-problems.ts`, `next-action.ts` and the schemas.
- **SQL, two connections:** two workers claim → each run once; a worker killed after the send and
  before `advance` → the next claim sends nothing (`already`); one key twice → one run; one open run
  per contact under a race; an imported tag starts nothing; an automation's tag starts at depth + 1
  and depth 4 starts nothing; 201 starts stop once; the version trigger; off ends runs; a merge
  moves runs; the message trigger skips reactions, old rows and quiet imports and never fails an
  inbound insert; EXPLAIN of the claim and the start over 5,000 runs.
- **http per role:** 404 while off; admin, admin-based custom role, sales, teacher, assistant; the
  409s and 422s; the chat stop with and without `inbox.send`.
- **e2e:** Task 12, stub only.

## With the switch off

Routes 404; the trigger writes nothing (unless event delivery is on); listeners write nothing;
`beforeSend` drops; the job switches every automation off once and ends open runs; the chat button
is hidden.

## What can start when

Today: Tasks 1, 2, 3. After `lane/crm-base`'s migrations: 4, 6, 7, 8, 11. After its TypeScript
part: 5 and 12 (tag and message starts). After phase 5 Part A: 9 (Part B adds the deal start). After
the campaigns plan's Tasks 2–3: 10.

## Corrections to the foundation

The campaigns plan's six, plus: `queueChatMessage` takes a `sender` that is a `wa_numbers.id`, and
`origin: { kind: 'automation', id: <run id> }`, so `beforeSend` finds the run; and the address it
picks for a contact follows the campaigns rule 4 (never a student's own number).

## Folder counts

`C/automations/`: 9 folders, `tests/`, `index.ts`. `C/` reaches 11 with the four plans and
`lane/crm-answers`' `ai/`. `web/features/crm/`, `web/routes/admin/(crm)/`, `phone/inbox/leads/`,
`phone/more/sections/`: +1 each.

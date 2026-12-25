# 77 · The CRM inside the platform: build plan (phase 7, automations)

> Executors: build task by task, test first (rule 14). Read docs/77 §4, §5, §8, §9, §11,
> `docs/77-crm-campaigns-plan.md` (advertisement, rest hours, who never gets a message), the
> foundation lane `lane/crm-base` and the board `docs/design/crm/Automation.dc.html` (layout only).
> Code references as in the campaigns plan: `api/`, `C/` = `api/messaging/numbers/crm/`, `S/`,
> `web/`, `phone/`, `mig/`, `shared/`, `cc/`. **(new)** = this plan creates it; **(base)** =
> `lane/crm-base` creates it; **(p5)** = phase 5 (`feat/crm-pipeline-checked`, `feat/crm-deals`).

**Goal:** «الأتمتة» behind `crm_automations_enabled` (exists, off): a published list of steps starts
for one person on a tag, a message, a stage or a time, waits, checks and sends through the
foundation, and stops the moment the person or a staff member writes, or the person says stop.

## Left out

- A canvas, loops, jumps back, steps that call outside systems or the AI.
- Instagram and Messenger sends (the channels plan adds them; WhatsApp only here).
- Editing on the phone: the phone lists, switches, tests and reads the log.
- Turning the old CRM's automations on (they are imported off; docs/77 §9 checks them first).
- A run per family member: a run belongs to one contact.

## What it stands on (confirm on develop before Task 2)

- **(base)** `queueChatMessage({ contactId, sender, content, lane, origin, dedupKey, expiresAt })` →
  `{ messageId, already }` or `window_closed`, `opted_out`, `no_number`, `number_not_direct`,
  `template_not_ready`; `origin_kind = 'automation'`; `beforeSend`; `marketingAllowed`.
- **(p5)** `lead.status_changed { lead_id, from, to }` from the trigger
  `leads_pipeline_event` → `crm_pipeline_lead_event()` (`mig/20261230000110_lead_status_event.sql`
  on `feat/crm-deals`), sent only while `crm_pipeline_on()`; `deal.stage_changed` (Part B).
- On develop: `contact.tag_added { contact_id, tag_id }` from `crm_contacts_tag_one`
  (`mig/20261229000160_contact_writes.sql:46-63`); the outbox (`enqueue_domain_event`,
  `mig/20261123000100_domain_events_outbox.sql:43-51`); listeners register in `onModuleInit`
  (`C/inbox/notes/inbox-mention.listener.ts:26-28`).

## The known fault: event ids (check first, plan for both)

develop parks at once every outbox row whose id is not an RFC 9562 uuid (envelope `id: z.uuid()`,
`shared/schemas/events/events.schemas.ts:5`; `deliver()` parks a row that does not parse,
`apps/api/src/common/infra/domain-events/outbox/event-transport.outbox.adapter.ts:187-189`). Five
producers cast `md5(...)::uuid`, which fails about 7 times in 8: `contact.tag_added`
(`20261229000160:61`), `contact.import_finished` (`20261229000170:267`), `conversation.assigned`
and the snooze wake (`20261227000140:164,210`), `lesson_ring.updated` (`20261226000110:72`).
`domain_event_id(p_key)` (`mig/20261218000250_lesson_room_events.sql:23-30`) already makes a
valid v5 id.

- **Repaired on develop** (a migration redefines all five with `domain_event_id`): Task 2 skips 2a.
- **Not repaired:** Task 2a ships `…100_event_ids.sql`, each function from its newest body with
  only the id expression changed to `domain_event_id('<same key text>')`. The auto-assign key
  gains the assignment time, else a second auto-assign of one chat is refused forever. The tag
  start cannot work without it, so Task 2a comes before every start.

## Decided rules, with the reason

1. **Starts.** `tag_added` (one tag), `message` (`first_ever`, `has_word` with up to 10 words,
   `any`), `stage_changed` (to one lead status; to one deal stage once Part B is there), `schedule`
   (a weekday set and an hour in the academy's zone, with a campaign audience of
   `docs/77-crm-campaigns-plan.md` rule 3, fixed at each firing). Reason: the four of docs/77 §8.
2. **Steps.** `wait` (5 minutes to 30 days, or until an hour of the day in the person's zone),
   `send` (template, text, or text with up to 3 buttons), `condition` (has tag, field equals, stage
   is, still a new client, answered since the start) with `yes` and `no` lists, `tag` (add or
   remove), `assign` (a person, or the turn of the sales auto-assign), `end`. At most 20 steps, 3
   levels of conditions, no jump back: a tree in one zod schema. Reason: a column reads without a
   canvas.
3. **Publishing checks**, each 422 with the step's key and name: a text or buttons step that can
   fall outside 24 hours (allowed only when the start is `message` and the waits before it add up
   to 23 hours or less, and no condition branch before it adds a wait) `text_outside_window`; a
   template not approved on the sending number `template_not_ready`; a tag step that adds the
   start's own tag `adds_own_start`; more than 20 steps or 3 levels `too_big`. Reason: WhatsApp
   refuses free text after 24 hours; a loop must be impossible.
4. **A published version never changes** (`crm_automation_versions`, a trigger refuses update and
   delete). A run keeps its version. Reason: a running person must not jump into new steps.
5. **Limits.** Once per person per automation by default (`once`); at most 3 automatic messages a
   person a day over all automations (academy day, `academyDayStart`), over it the step waits for
   the next day; 200 starts an hour per automation, then it stops itself (`stopped`,
   `too_many_starts`) and rings the admins once; depth 3 ends a chain. Reason: one wrong tag must
   never message the academy.
6. **Advertising.** Every automation message is advertising: `marketingAllowed` before planning a
   send and again in `beforeSend`; a marketing template also obeys the 7-day gap of the campaigns
   plan rule 6; rest hours 23:00–08:00 in the person's zone move the step to 08:00. Reason: «stop»
   ends automations at once; codes, reminders and reports never pass this owner.
7. **A run ends** (`ended`, with `end_reason`) when: the person writes (`replied`; not the message
   that started it), a staff member writes in that chat (`staff_wrote`), the person stops
   (`stopped`), the contact gets a guardian (`became_family`), staff press «أوقف الأتمتة لهذا
   العميل» (`staff_stop`), the automation is switched off (`turned_off`) or the section is
   (`section_off`), the window closed for a text (`window_closed`), depth 3 (`too_deep`). Each is
   checked when a step is claimed and again in `beforeSend`; the `replied` end is also written at
   once by the `message.received` listener. Reason: a person who answers is talking to staff now.
8. **Nobody twice.** A start is `unique (automation_id, event_key)`; one open run per automation
   and contact (partial unique index); a done step is `unique (run_id, step_key)`; a send uses
   `dedupKey 'automation:<run>:<step_key>'`, so a crash between the send and the step note sends
   nothing twice (`already` is true, the step is noted). A row with an unknown end is never sent
   again by the job.
9. **Claiming.** `for update skip locked`, a lease of 2 minutes, compare and set on `version`. A
   crashed worker's run is claimed again after the lease; its send is the same dedup key.
10. **The follow-ups job.** While `auto_messages_enabled` is on and the `follow_up_slots` rule is on
    (one exported reader taken out of `api/messaging/follow-ups/follow-ups.job.ts:75-101`; phase 5
    Task 4 makes it; if phase 5 is not on develop, this plan's Task 5 does), an
    automation whose start is `stage_changed` to `interested_no_slot` or `no_reply`
    (`FOLLOW_UP_STATUSES`, `shared/messaging/lesson/timing/timing.ts:14`) or a `schedule` that can
    include new clients cannot be switched on: 409 `follow_ups_active`. Reason: two writers to the
    same silent person.
11. **Who.** `automation.manage`, admin base, `@CrmSection('automations')`; the log shows names
    only with `inbox.read`. «أوقف الأتمتة لهذا العميل» in the chat needs `inbox.send` and the
    section on. Teachers never see an automation, a run or its reason.
12. **Test run.** On a contact whose WhatsApp address is the phone of an active staff profile
    (`profiles.phone_e164`, not disabled): `is_test`, every wait 30 s, real sends to that phone only;
    any other contact 409 `not_team`.

## Data (migrations `20270103000100`–`199`, or the first free day after the campaigns plan)

Same file rules as the campaigns plan (lock timeout, rollback header, revokes, `search_path`).

- `…100_event_ids.sql` (Task 2a, only when not repaired).
- `…110_automation_tables.sql` **(new)**:
  - `crm_automations (id uuid pk, name text 1–80, state text check in ('off','on','stopped') default
    'off', stop_reason text, live_version uuid, draft jsonb not null, sender_key text not null,
    once boolean not null default true, imported boolean not null default false, created_by,
    created_at, updated_at, version int not null default 1)`; check `stop_reason` iff stopped;
    `on` needs `live_version`.
  - `crm_automation_versions (id uuid pk, automation_id → crm_automations on delete cascade, no int,
    trigger_kind text check in ('tag_added','message','stage_changed','schedule'), trigger jsonb,
    steps jsonb, published_by, published_at)`; `unique (automation_id, no)`; index
    `(trigger_kind, automation_id)`; trigger `crm_automation_versions_frozen` raises on update or
    delete.
  - `crm_automation_runs (id uuid pk, automation_id, version_id, contact_id uuid not null, event_key
    text not null, state text check in ('waiting','working','done','ended','failed'), end_reason
    text, next_step text, due_at timestamptz, lease_until timestamptz, depth int check 1–3,
    cause_run_id uuid, is_test boolean not null default false, once boolean not null, started_at,
    updated_at, version int not null default 1)`; `unique (automation_id, event_key)`; `create
    unique index … (automation_id, contact_id) where state in ('waiting','working')`; `create
    unique index … (automation_id, contact_id) where once and not is_test`; `(due_at) where state
    = 'waiting'`; `(lease_until) where state = 'working'`; `(contact_id, state)`; `(automation_id,
    started_at)` (the hourly count).
  - `crm_automation_steps (run_id → crm_automation_runs on delete cascade, step_key text, outcome
    text, message_id uuid, tag_id uuid, done_at timestamptz, primary key (run_id, step_key))`;
    index `(tag_id, done_at) where tag_id is not null` (finding the run that added a tag).
  - RLS on, no policy, revoke from `anon, authenticated`; reads through `service_role` RPCs.
- `…120_automation_start.sql`: `crm_automation_start(p_kind text, p_event_key text, p_contact
  uuid, p_facts jsonb) returns int` **(new)**: matches live versions of `on` automations by
  `trigger_kind` and `p_facts` (tag id, words, lead status), finds the cause run (a step that
  added this tag to this contact in the last 5 minutes → depth + 1; depth 4 starts nothing),
  inserts runs `on conflict do nothing`, and stops an automation past 200 starts in the last hour
  by `crm_automation_set` in the same call. Reads the switch: off writes nothing.
- `…130_automation_runs.sql`: `crm_automation_claim(p_limit int, p_now timestamptz) returns setof
  …` (waiting and due, or working with an expired lease; `for update skip locked`; sets
  `working`, `lease_until = p_now + 2 minutes`, `version + 1`); `crm_automation_advance(p_run,
  p_version, p_step jsonb) returns boolean` (the step row and the run's next step, due time or end,
  one transaction, compare and set); `crm_automation_end(p_contact uuid, p_reason text,
  p_automation uuid) returns int` (ends open runs of a contact, or every open run of one
  automation when `p_contact` is null); `crm_automation_set(p_id, p_actor, p_from, p_to,
  p_version, p_reason)` (on, off, stopped; off ends waiting runs; audited). All **(new)**.
- `…140_message_received.sql`: trigger `messages_received_event` **(new)** `after insert on
  messages for each row when (new.direction = 'inbound')`, a guarded block that turns any error
  into a warning (pattern `mig/20261227000110_inbox_status.sql:46-49`), only while a reader is on
  (`crm_automations_on()` **(new)**, written like phase 5's `crm_pipeline_on()`: false
  unless the setting is the boolean true), skipping the academy's own numbers; it takes no lock and
  writes no row but the outbox: `enqueue_domain_event('message.received', {message_id,
  conversation_id}, domain_event_id('message.received:' || new.id))`. Reactions and edits are
  updates, so they never fire it.
- `…150_lead_event_wide.sql` (after phase 5 Part A): `crm_pipeline_lead_event()` from its newest
  body with `crm_pipeline_on()` widened to `crm_pipeline_on() or crm_automations_on()`.
- `…160_automation_push_kind.sql`: `alter type public.push_kind add value if not exists
  'automation_stopped'`, alone.

Locks: no automation function takes a phone lock; sends go through `queueChatMessage`, which takes
its own. The run row is the only row locked. Rollback: drop the trigger first, then the
functions, then the tables; `crm_pipeline_lead_event` back to its phase 5 body.

## Contracts (`shared/messaging/chat/crm/automations/` (new))

- `AUTOMATION_STATES`, `RUN_STATES`, `END_REASONS`, `TRIGGER_KINDS`, `STEP_KINDS`,
  `CONDITION_KINDS`, `PUBLISH_PROBLEMS`: named `z.enum`s with their words.
- `automationStepSchema`: a recursive `z.discriminatedUnion('kind', …)` of `z.strictObject`s with
  `key` (a short id unique in the tree), `wait { minutes 5–43200 } | { until_hour 0–23 }`, `send {
  template_key, params } | { text 1–1000 } | { text, buttons 1–3 of 1–20 chars }`, `condition {
  test, yes: Step[], no: Step[] }`, `tag { op, tag_id }`, `assign { to: uuid | 'turn' }`, `end`.
  `automationDraftSchema { name, trigger, steps, once, sender_key }`; the pure `publishProblems(draft,
  facts)` gives every problem of rule 3 with its step key.
- Payload `message.received { message_id, conversation_id }` in the event catalogue.
- Answers `z.object`, requests `z.strictObject`; an unknown state word on an installed phone shows
  the automation as off and offers no switch.

## Routes (`@CrmSection('automations')`, `automation.manage`, admin base)

| Route                                                     | Answer and errors                                           |
| --------------------------------------------------------- | ----------------------------------------------------------- |
| `GET /crm/automations`                                    | list with state, live version, starts today, `server_now`   |
| `POST /crm/automations`                                   | 201 draft                                                   |
| `GET /crm/automations/:id`                                | draft, live version, problems                               |
| `PUT /crm/automations/:id/draft` `{ version, draft }`     | 200; 409 `stale`                                            |
| `POST /crm/automations/:id/publish` `{ version }`         | 201 version; 422 with the problems                          |
| `POST /crm/automations/:id/state` `{ from, to, version }` | 200; 409 `state_changed`, `follow_ups_active`, `no_version` |
| `POST /crm/automations/:id/test` `{ contact_id }`         | 202; 409 `not_team`                                         |
| `GET /crm/automations/:id/runs?state=&cursor=`            | 25 a page, steps, end reasons; names only with `inbox.read` |
| `POST /crm/automations/contacts/:contactId/stop`          | `inbox.send`; 200 `{ ended }`; audited                      |

## Jobs and events

- Listeners **(new)**, each `x.listener.ts`, safe twice, writing through one SQL call and then
  kicking the job: `contact.tag_added` → `crm_automation_start('tag_added', 'tag:' || event.id, …)`;
  `message.received` → `crm_automation_end(contact, 'replied')` for runs started before this
  message, then `crm_automation_start('message', 'msg:' || message_id, …)`; `lead.status_changed`
  → start with `'lead:' || event.id`.
- `CrmAutomationsJob` **(new)**, `@BackgroundJob({ name: 'crm-automations', kick: 'kick' })`, a
  `TickerJob` every 30 s, `// poll: a wait ends at a time and a schedule fires at an hour`. Pass:
  gate on, else return; the due schedules → `crm_automation_start('schedule', 'sched:<id>:<day>:<hour>')`
  per person of the audience in one call; `crm_automation_claim(20, now)`; for each claimed run the
  pure `nextAction(run, facts)` (rules 5–7) → send through `queueChatMessage`, tag through
  `crm_contacts_tag_one`, assign through `crm_inbox_assign(p_conversation, p_profile, p_by)`
  (`mig/20261227000140_inbox_writes.sql:93`; `turn` asks `crm_inbox_turns`), or end; then
  `crm_automation_advance`. Facts for all claimed runs come from one batched read.
- `beforeSend` owner `AutomationBeforeSend` **(new)** for `origin_kind = 'automation'`: drop when a
  rule-7 end holds, wait in rest hours.
- Event `automation.updated { automation_id }` **(new)** from `crm_automation_set` and publish; the
  client map refreshes the list and the open editor.

## Screens

- **Web** `web/features/crm/automations/` (new): `AutomationsPage/` (one table: name, start, state,
  starts today; «أتمتة جديدة»), `AutomationEditor/` with tabs «الخطوات», «سجل التشغيل»,
  «الإعدادات» (kit `tabs`), `StepColumn/` (one column of step cards with the rail and «+» between
  them; a condition shows its «نعم» and «لا» lists indented, one level each), `StepPanel/` (the
  chosen step's form beside the column on wide screens, a `Drawer` under 768 px), `RunLog/`
  (table), `TestDialog/`. A publish problem stands on its step card as a `FormAlert` line and in a
  list at the top that jumps to it. Route `web/routes/admin/(crm)/automations/{index,$id}.tsx`.
- **Phone** `phone/inbox/leads/automations/` (new): list with a switch per row (`InlineConfirm`
  before on), the test sheet, the run log (`LazyList`); route `apps/staff-mobile/app/(tabs)/more/
  automations/{index,[id]}.tsx`; row `phone/more/sections/AutomationsMoreRow/`.
- **Chat**: «أوقف الأتمتة لهذا العميل» in the contact panel (web) and the person sheet (phone),
  shown only when the contact has an open run.
- States: off (no request), no right, loading, error with retry, empty list, a draft never
  published, an imported automation (the board's note), offline (switch and test refused with the
  offline words), stopped with its reason.

## Words (`crm.automations.*`)

«الأتمتة» · «أتمتة جديدة» · «الخطوات» · «سجل التشغيل» · «الإعدادات» · states «متوقفة / تعمل / أوقفت
نفسها» · starts «عند إضافة وسم / عند رسالة جديدة / عند تغيّر المرحلة / في يوم وساعة» · steps «انتظر /
أرسل رسالة / شرط / أضف وسمًا أو أزله / أسند / إنهاء» · «نعم / لا» · problems «نص حر قد يصل بعد 24 ساعة
من آخر رسالة للعميل؛ اختر قالبًا معتمدًا» · «القالب غير معتمد على هذا الرقم» · «هذه الخطوة تضيف وسم
البداية نفسه» · «أكثر من 20 خطوة أو 3 مستويات» · «أوقفت الأتمتة نفسها: أكثر من 200 بداية في ساعة» ·
«لا تعمل مع رسائل المتابعة التلقائية لنفس العملاء؛ أوقف المتابعة أولًا» · «أوقف الأتمتة لهذا العميل» ·
end reasons «ردّ العميل / كتب أحد الموظفين / طلب الإيقاف / أصبح من العائلات / أوقفها موظف / أُطفئت
الأتمتة / أُطفئ القسم / انتهت نافذة الرد / سلسلة أعمق من 3».

## Tasks (in order; each test first)

1. **Plan** (this file). Done.
2. **Event ids** (2a, only if not repaired): `mig/…100_event_ids.sql`; SQL spec
   `e2e/tests/messaging/crm-event-ids.sql.spec.ts` (new): every producer's id passes the
   envelope's uuid check; a second auto-assign of one chat is delivered. Needs: nothing. Commit
   `fix(db): give every crm event a valid id`.
3. **DB.** `mig/…110`–`…140`, `…160`; `packages/db/src/types.ts`; text tests in
   `C/automations/tests/` (new); SQL specs `e2e/tests/messaging/crm-automation*.sql.spec.ts` (new)
   under `developOnly` in `e2e/areas.json`. Failing first: «Tests, SQL». Needs: 2.
4. **Shared.** `shared/messaging/chat/crm/automations/*` (new), the two event kinds in the catalogue
   and in `event-handlers.ts`, builders `anAutomation()`, `aRun()`, i18n. Failing first: the step
   tree refuses 21 steps, a fourth level, an unknown kind and extra keys; `publishProblems` for each
   rule-3 case with its step key. Needs: nothing.
5. **API.** `C/automations/{list,editor,publish,state,runs,test,job,listeners,send-check,store,
   access}/` (new; controllers are Nest modules), the sections service end on off, the chat stop
   route. Failing first: «Tests, http» and the pure `next-action.ts`, `window-check.ts`,
   `rest-hours` reuse from the campaigns plan, Stryker on them. Needs: 3, 4 and `lane/crm-base`.
6. **Client core.** `cc/messaging/templates/crm/automations/` (new). Needs: 4.
7. **Web.** As in «Screens», nav, `ADMIN_PAGES`, the contact panel button. Design review. Needs: 6.
8. **Phone.** As in «Screens». Design review. Needs: 6.
9. **Stage start.** `mig/…150_lead_event_wide.sql` and the `lead.status_changed` listener, with
   their tests. Needs: phase 5 Part A on develop.
10. **Ship.** Browser spec `e2e/tests/messaging/crm-automations.spec.ts` (publish refused on a text
    step, a tag start sends once through `tools/wa-stub`, a reply ends the run), areas, pictures.

## Tests

- **Unit and property:** the step tree (property: no generated tree passes with a jump back or a
  fourth level); `publishProblems`; `nextAction` for every end reason; the 3-a-day limit across
  automations; rest hours as in the campaigns plan.
- **Mutation:** `publish-problems.ts`, `next-action.ts`, `window-check.ts`, the schemas.
- **SQL, two connections:** two workers claim → each run once; a worker killed after the send and
  before `advance` → the next claim finds `already` and sends nothing; two events with one key →
  one run; one open run per contact under a race; 201 starts in an hour stop the automation once;
  depth 4 starts nothing; the version trigger refuses an update; off ends waiting runs; the
  message trigger fails into a warning and never stops an inbound insert; EXPLAIN for the claim
  and the start over 5,000 runs.
- **http per role:** 404 while off; admin, admin-based custom role, sales, teacher, assistant; the
  409s and 422s; the chat stop with and without `inbox.send`.
- **e2e:** Task 10, stub only.

## With the switch off

Routes 404; the trigger writes no outbox row; listeners write nothing; the job returns; the
sections service ends every waiting run (`section_off`) before writing the setting; the chat
button is hidden. Turning it on starts nothing old: an automation must be switched on again.

## What can start when

- **Today:** Tasks 1, 2 (the event ids, needed by develop anyway) and 4.
- **After `lane/crm-base`:** 3, 5–8 and 10 (with tag, message and schedule starts).
- **After phase 5 Part A:** Task 9 (the stage start). Part B adds the deal-stage start later.
- **After the campaigns plan's Task 3:** the schedule start reuses its audience schema; before it,
  ship the other three starts and leave `schedule` refused (422 `not_ready`).

## Folder counts

`C/` gains `automations/` (6 → 7 with the campaigns plan); `C/automations/` 12 folders (with `tests/`) + 1 file;
`shared/messaging/chat/crm/` +1; `cc/…/crm/` +1; `web/features/crm/` +1;
`web/routes/admin/(crm)/` +1; `phone/inbox/leads/` +1; `phone/more/sections/` +1.

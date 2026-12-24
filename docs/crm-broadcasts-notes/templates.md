# Map: templates and consent (phase 6, Broadcasts)

Read on develop `0412b9fdff`. Phase 5 was read on `origin/feat/crm-deals` (`77c1e08c98`). Nothing was run,
queried or sent. Short prefixes used in the evidence:

- `MIG/` = `packages/db/supabase/migrations/`
- `SH/` = `packages/shared/src/messaging/`
- `MSG/` = `apps/api/src/modules/messaging/`, `WA/` = `apps/api/src/modules/messaging/whatsapp/`

## 1. Short answers

1. A broadcast can use a template that is approved, on the chat line, not sent by code, with no PDF header and no unfilled link button. Today two marketing templates pass: `free_trial_invite`, `welcome_greeting`.
2. Variables are numbered `{{1}}` to `{{9}}`. The names in `params` are labels only. Nothing on the server fills them per person, and there is no fallback value anywhere.
3. A template row stores the key and the values. The text is drawn when the chat is read, from the template as it is now.
4. Yes: a marketing template can be written and sent to Meta from the platform, on the chat line. Approval is not pushed to us: somebody must press «مزامنة».
5. An opt-out exists only on a lead. A family or a teacher without a lead row has no place for it.
6. Typing «إيقاف» works today, for leads. For a family or a teacher with no lead row on that number it records nothing.
7. The opt-out stops only `follow_up_slots`. Utility messages never read it, and must not.
8. Smallest correct place: two or three nullable columns on `contact_identities` (section 8).

## 2. The table `message_templates`

| Column | Meaning | Evidence |
|---|---|---|
| key, meta_name, language | our key; the name and language at Meta, unique together | `MIG/20261001000141_message_templates.sql:11-13,30` |
| status | not_submitted, pending, approved, rejected, paused, disabled, missing | same file `:6-7` |
| category | utility or marketing (authentication came later) | same `:8,14`; `WA/messages/submit/wa-submit.ts:41` |
| header_format | null or `document` only | same `:15-16` |
| body_ar, footer_ar, params, buttons | the text; `params[0]` names `{{1}}` | same `:17-22` |
| line | the line whose WhatsApp account approved it; default notifications | `MIG/20261012000340_template_lines.sql:17-22` |
| sales_starter | allow-list for restricted roles, not a marketing flag | `SH/templates/restricted-templates.ts:4-7` |
| number_id | the template's own number; null = the role's default number | `MIG/20261024000633_numbers_routing.sql:10-13` |
| display | header and buttons as Meta shows them; display only | `MIG/20261028000954*.sql:14-17` |
| samples | Meta's review sample per `{{n}}` | `WA/template-review.ts:18-21` |
| created_by, approved_edits | who wrote it; edits made while approved | `MIG/20261114000100*.sql:19-31` |

- `message_template_numbers` holds the approval per number (`MIG/20261024000633_numbers_routing.sql:20-32`).
- Admins read the table, only the API writes it (`MIG/20261001000141_message_templates.sql:93-99`).
- No other table has a foreign key to it. `broadcasts.template_key` would be the first.

## 3. Sync with Meta

- It runs at four moments only: 5 seconds after boot, when a line is saved as `meta` or `crm` (not `kapso`), on the admin's «مزامنة», and right after a submit from the author screen or an edit (`WA/templates/sync/template-verifier.ts:24,27,60-63,79-85`; `WA/templates/author/template-author.ts:62-63`; `WA/templates/edit/template-editor.ts:85`). `WA_TEMPLATE_SYNC` off answers 409 (`WA/templates/catalog/template-env.ts:11-16`).
- There is no webhook for template status: a search for `template_status` in `apps/api/src` finds only the CRM's hand-set status. (A comment in `WA/templates/edit/template-editor.ts:82` speaks of a webhook; none exists.) An approval that comes an hour later is not seen until the next sync.
- The sync writes status, quality, meta_id, last_error, body, footer, buttons and display. **It never writes `category`** (`WA/templates/sync/template-sync.ts:87-109`). If Meta moves a template to marketing, our row still says utility. The real one is on each sent row, `messages.wa_pricing_category` (`MSG/webhook/status/webhook.status.ts:56`).
- New approved templates of the account are imported. Named variables, a media header, a header variable and a button that needs a value are skipped with a reason (`WA/templates/sync/template-import.ts:33-61,70-83`). Imported variables are called `var_1`, `var_2` (`:92`).
- A send that Meta refuses with 132001 marks the row `missing` (`WA/templates/check/template-missing.ts:15-37,66-79`).

## 4. Which templates a broadcast can use

Rule taken from the code, each part with its reason:

| Condition | Why | Evidence |
|---|---|---|
| status approved | the sender reads approved rows only (plus a few keys gated by the CRM) | `WA/templates/gate/template-gate.repo.ts:16-28` |
| line is chat | the owner decided the chat line; the sender takes the template's own line | `packages/shared/src/messaging/numbers/routing.ts:43-63` |
| approved on the number that sends | with number_id set, approval is per number | `WA/numbers/number-route.ts:102-111` |
| not code-bound | reminders, reports, renewal_due and others are filled by code | `SH/templates/templates.ts:8-34`; `SH/templates/author/code-bound.ts:15-22` |
| not an own-button template | rating, feedback and join links carry a signed link | `SH/templates/restricted-templates.ts:22-26` |
| no document header | it needs a PDF per person | `WA/messages/wa-components.ts:32-37` |
| not authentication | codes are sent by the API only | `MSG/inbox/send/thread-send.service.ts:122-123` |
| no `{{1}}` in a link button, or one we fill | an empty suffix fails the row (132000) | `WA/messages/wa-components.ts:68-73` |

- Against today's facts: `free_trial_invite` and `welcome_greeting` pass. Neither is in `TEMPLATE_KEYS`. `academy_message` and `follow_up_slots` are `missing` at Meta. The other approved ones are utility.
- How many variables those two have cannot be read from the code: Meta's import wrote them.
- The board shows `welcome_greeting` as utility and `renewal_due` as usable. Both are wrong for us.
- `sales_starter` must not be the filter. The admin form creates rows with it off (`WA/templates/create/template-create.ts:38`), so a new campaign template would be hidden.
- Filtering on «marketing only» needs the sync to write `category` first (section 3).

## 5. Variables, filling and the text in the chat

**How they are described.** `message_templates.params` is an ordered list of names. A send stores
`messages.template_params = {"1": …, "9": …, button, buttons, payloads, document, crm}` (`SH/templates/templates.ts:43-65`).

**How they are filled today.**
- By a producer in code (reminders, follow-ups), or by a person in the composer.
- The composer prefills four names only: `student_names`, `student_name`, `teacher_name`, `contact_name` (`SH/templates/prefill.ts:18-35`). Everything else is typed.
- Labels come from `inbox.composer.paramNames` in `packages/shared/i18n/ar.json:3701`; an unknown name gets «variable n» (`apps/staff-web/src/features/messaging/inbox/composer/lib/template-params.ts:26-34`).
- No server code turns a contact into values, and no fallback exists. The board needs both («وإن لم يوجد»). This is new work.

**What refuses a value.**
- An empty `{{n}}`: 400 `missing_params` at queue time (`MSG/inbox/send/template-params.ts:16-21`), or 132000 at send (`WA/messages/wa-components.ts:22-29`).
- A line break, a tab or five spaces: 132018. A filled body over 1024 characters (`SH/templates/free-text/free-text.ts:36-44,95-102`). `sendableTemplateParams` cleans values (`:80-90`).

**How it is drawn.**
- `renderTemplateBody(body, params)` replaces each `{{n}}`; a missing one stays visible (`SH/templates/render.ts:16-21`).
- `templateBlock` adds the header, footer and buttons (`SH/templates/template-block/template-block.ts:95-106`).
- The chat uses the stored `body` if there is one, else the drawn text (`WA/messages/message.mapper.ts:120`). With a stored body the header, footer and buttons are not shown (`WA/messages/message.views.ts:69-77`).
- So a broadcast row = `template_key` + `template_params`, with `body` null. It then appears in the person's chat with no extra copy. This solves the owner's complaint about the last campaign.
- The template is read as it is now, through a 60 s copy (`WA/templates/catalog/templates.repo.ts:34-45`). An edit changes how old bubbles read.

**Preview parts to reuse.** Web: `apps/staff-web/src/features/messaging/templates/preview/TemplatePreview.tsx:11-31` and
`…/inbox/composer/components/TemplateParamFields.tsx:37-110`. Phone: `apps/staff-mobile/src/inbox/composer/TemplatePreview.tsx:10-41`.

## 6. Writing a marketing template and sending it to Meta

| | Admin form | Author form |
|---|---|---|
| Route | `POST /messaging/templates`, then `POST …/:key/submit` | `POST /messaging/templates/authored` |
| Permission | `templates.manage` and an admin base role | `templates.author` (admin, sales) |
| Line | picked in the form (chat or notifications) | always chat |
| Category | utility or marketing, starts on utility | utility or marketing, suggested from the text |
| Parts | text header, footer, 3 buttons (2 links), 9 variables | footer, 3 quick replies, 9 variables |
| Reaches Meta | on the submit confirm | at once |
| sales_starter | off | on, every restricted picker shows it when approved |
| Limit | none found | 5 new ones a day |

- Evidence: `SH/templates/catalog/templates.routes.ts:15-60`; `SH/templates/template-create.ts:11-20,76-90`; `WA/templates/create/template-create.ts:21-40`; `WA/templates/sync/template-submit.ts:27,43-83`; `SH/templates/author/template-edit.ts:50-70`; `WA/templates/author/template-author.row.ts:19-44`; `SH/templates/author/author-rules.ts:14,46-51`; `MIG/20261114000100*.sql:33-35`.
- The submit goes to the account of the row's own line (`WA/templates/sync/template-submit.ts:56,65`). The payload has header, body with samples, footer and buttons (`WA/messages/submit/wa-submit.ts:40-52,70-82`).
- Screens. Web admin: Settings, Communications, Templates (`apps/staff-web/src/features/messaging/templates/TemplateHealth.tsx`, `create/CreateTemplateDialog.tsx:25-58`). Web sales: `/sales/templates`. Phone: `apps/staff-mobile/src/inbox/composer/templates/TemplateCreateScreen.tsx`, the author form only.
- So a new campaign needs no other tool to write, submit and preview a template. Two gaps are left: approval is seen only after a sync, and an image header is not possible.
- Body rules checked before Meta: no variable first or last, no two side by side, numbered 1..n (`WA/template-review.ts:29-39`). An approved template takes 1 edit a day and 10 in 30 days, and an edit sends it back to review (`SH/templates/author/edit-limits.ts:5-8`). While pending it cannot be sent.
- A `https://wa.me/…` link passes our schema (`SH/templates/template-create.ts:48`). Meta refuses it.
- The old footer «للإيقاف أرسل: إيقاف» fits: 60 fixed characters (`SH/templates/template-create.ts:14,29-37`).

## 7. What records «do not write to this person» today

**The stop words.** وقف, ايقاف, وقف الرسايل, وقف الرسائل, الغاء الاشتراك, stop, unsubscribe
(`SH/replies/quick-reply.ts:39`). They match **anywhere in a message of any length** and beat every other
intent (`:116-119,128-137`).

**Button or text.** `intentOf` reads the button payload, else the typed text (`MSG/webhook/inbound/webhook.inbound.ts:23-27`).
Typing works. The e2e test proves the typed and the tapped form (`e2e/tests/messaging/inbound-stop.spec.ts:21-39`).

**What it does, by person.**

| Who writes «إيقاف» | Today | Evidence |
|---|---|---|
| a lead | `follow_up_paused = true`, `follow_up_paused_by = 'lead'`, audited, own alert | `MSG/webhook/inbound/webhook.quick-reply.ts:74-77,101-111` |
| an unknown number or an imported contact | first becomes a lead with a salesperson, then paused | `MSG/webhook/inbound/webhook.inbound.store.ts:55`; `apps/api/src/modules/sales/leads/leads.service.ts:50-57` |
| a family or teacher with a lead row on that phone | that lead is paused | `webhook.inbound.store.ts:48-54` |
| a family or teacher without one | the message is stored, nothing is recorded | the same lines; `inbound-stop.spec.ts:41-49` |
| a job applicant | no lead, nothing recorded | `leads.service.ts:45` |
| an active teacher on the notifications line | not even mirrored into the inbox | `MSG/webhook/crm-inbound/crm-inbound.service.ts:16-21` |

- Other messages of the notifications line reach the same handler (`crm-inbound.service.ts:98`), so stop works on both lines.
- `follow_up_paused` has two meanings: the staff's pause and the person's stop (`MIG/20261001000142_messaging.sql:71-75`). A staff «resume» sets `follow_up_paused_by` to null (`apps/api/src/modules/sales/leads/lead-profile.service.ts:49-59`). The person's stop is then gone; only the audit row stays.
- Meta's own «stop marketing» is error 131050 and the per-person marketing limit is 131049 (`packages/catalog/src/integrations/wa-errors.ts:14,35`). We only show them. 131050 cannot be retried (`SH/wa.ts:135-143`). Nothing writes it to the person. These codes can also come after `sent`, by the status webhook (`MSG/webhook/status/webhook.status.ts:47-49`; parsed from `errors.0.code`, `MSG/webhook/parse/webhook.parse.ts:96`). Not verified: that Kapso always passes Meta's code on.
- No other flag exists: a search for opt-out, consent, do-not-contact and blocked people in the migrations, the API and the packages found none. The two do-not-message families are recorded nowhere.

**Own numbers.** `OwnNumbers.notIn()` gives the list to exclude, exact match (`MSG/numbers/own/own-numbers.ts:21-62`). If its first
read fails it hides nobody (`:26-28`).

**Test accounts.** `is_test` exists on `profiles` and `students` only (`MIG/20261117140100_test_accounts.sql:28-29`), not on guardians,
teachers, leads or contacts. Precedent for the filter: `apps/api/src/modules/finance/receivables/receivables.repo.ts:32`.

**The follow-ups job, as a precedent.**
- Who gets it: leads in `interested_no_slot` or `no_reply`, not paused, with a step left, never our own numbers (`MSG/follow-ups/follow-ups.repo.ts:37-50`; `SH/lesson/timing/timing.ts:14-17`).
- It fails closed: automatic messages off, or the rule off or unreadable, queues nothing (`MSG/follow-ups/follow-ups.job.ts:74-78`).
- Dedup key = lead + silence + step (`MSG/follow-ups/follow-ups.plan.ts:57-60`). Only rows that never left are queued again (`:73,81-87`). Each row has an expiry (`:97-107`).
- It checks again at send time: paused, status changed, wrote again (`WA/sender/send-stale.ts:113-119`).
- It has **no** quiet hours, no daily cap and no test-account filter. There is no quiet-hours code to copy. Its template is `missing`, so it sends nothing now.

## 8. Where one opt-out per person should live

**Utility messages.** The sender reads the lead's pause for `follow_up_slots` only (`WA/sender/send-stale.ts:46-51`). Reminders, bookings,
reports, codes and staff texts never read it. Keep it so. A person's opt-out is read by the broadcast,
and by later automations that sell something, never by the shared sender for all rows.

A check by category would also break staff chat: `welcome_greeting`, a marketing template, is the default
reopen template sent before a staff text to a closed chat (`packages/settings/src/domains/messaging.ts:63-66`).

**Three places compared.**

| Place | For | Against |
|---|---|---|
| `leads` | exists | no family, teacher or contact; a staff resume erases it |
| `contacts` | one row per person | merge and absorb copy a fixed list of things, so both must change; phase 5 already replaces both (`MIG/20261230000170_contact_deals.sql:1-12` on `feat/crm-deals`). When a number moves to another contact and the old one is not absorbed, the opt-out stays behind (`MIG/20261229000120_contact_ensure.sql:50-55,107-113`) |
| `contact_identities` | one row per channel and number, unique; the row itself moves on a merge and on a relink, so no function changes | «per person» must be read as «any of the person's numbers» |

**Recommended: `contact_identities`.** For example `marketing_opt_out_at timestamptz`, `marketing_opt_out_source`
(person, meta, staff) and `marketing_opt_out_by`. Reasons:
- Every kind of person has one: contacts link to a lead, a guardian or a teacher, and identities hold their numbers (`MIG/20261222000100_crm_conversations.sql:40-68`).
- The stop and Meta's 131050 both arrive for a number. The write is one row by a unique key (`:63`).
- Merge moves identity rows whole (`MIG/20261229000165_contact_merge.sql:78`; phase 5's copy keeps that line, `:72`). A relink only rewrites `contact_id` (`MIG/20261229000120_contact_ensure.sql:107-110`).
- The person is out if any of their WhatsApp identities is out. The index on `contact_id` serves that read (`:67-68`).

**What must change with it.**
1. `QuickReplies.stop` also writes the opt-out by phone, for everyone, and still pauses the lead (`MSG/webhook/inbound/webhook.quick-reply.ts:74-77`). It runs after the message is stored (`webhook.inbound.service.ts:73-83`), and storing normally creates the identity (`MIG/20261222000110_crm_conversation_ensure.sql:137-148`). That step can fail with a warning only (`:115-124`), so do it in one SQL function that calls `crm_contact_ensure` first. The API never calls that function today. A failure there deletes the stored message so it is tried again (`webhook.inbound.service.ts:81-88`): make it repeatable.
2. Backfill: leads with `follow_up_paused_by = 'lead'`, joined to identities by phone. No merge table needed.
3. The status webhook and the sender write 131050 as source `meta`. 131049 is only «not now».
4. A staff switch on the contact, audited: set or clear all the person's WhatsApp numbers. It covers the two do-not-message families.
5. Read it twice: when the audience is made, and again just before sending. Broadcast rows need a mark the sender can see. The precedent is a `dedup_key` prefix (`WA/sender/send-stale.ts:54-56,138-140`), e.g. `broadcast:<id>:<contact>`.
6. The e2e case for a guardian (`inbound-stop.spec.ts:41-49`) gets a new line: still no lead, but opted out.

## 9. Traps

1. `category` in our table can be old. Do not trust «utility» to mean «not marketing».
2. Do not check the opt-out for all rows or by category. Reminders, reports, codes and the reopen template must go.
3. «Resume» on a lead erases the person's stop. Do not derive the opt-out from the lead flag.
4. «وقف» and «ايقاف» match inside a sentence. Once families count, «نريد إيقاف الحلقات أسبوعًا» would opt them out.
5. Do not add a column to `contacts` without changing merge and absorb, from phase 5's versions, not develop's.
6. Leave `body` null on broadcast rows, or the footer (the stop hint) and buttons vanish from the chat.
7. Do not edit a template during a campaign: it goes to pending, rows wait, and old bubbles change text.
8. `created_by` set on a row marks a waiting chat as answered (`MIG/20261229000140_contact_status_follow.sql:63-65`) and takes a lock per phone (`:40-46`). `created_by` null with a dedup key shows the message as automatic (`WA/messages/message.mapper.ts:66-68`).
9. Map `{{n}}` to a source and a fallback per broadcast. `params` names are often `var_1`. One empty value fails the row.
10. Clean each value and check 1024 characters per person, not once for the template.
11. `contacts.display_name` is a full name and can be null (`MIG/20261222000100_crm_conversations.sql:42`). For a first name reuse `firstName` (`packages/schedule/src/classroom/meetings.ts:36`); it gives an empty string for a blank name, so the fallback is still needed.
12. Exclude code-bound templates by `isCodeBound`. `renewal_due` has 12 rows held on purpose.
13. A stop button on a template needs words the stop list knows, or a `stop:` payload. The sender adds no payload by itself (`WA/messages/wa-components.ts:53-54`).
14. An authored template is on every restricted picker once approved. Campaign text for one group then shows to sales and teachers.
15. If the chosen number is off or lacks the approval, routing can pick another chat number that has the template approved (`SH/numbers/routing.ts:56-63`).

## 10. Open (the code cannot decide)

1. Marketing templates only, or also approved utility ones? Suggested: marketing only.
2. For a family or teacher, must «إيقاف» be the whole message? Suggested: yes, or a reply to a broadcast.
3. Who may set or lift an opt-out by hand, and may staff lift a person's own stop?
4. Do stops that staff erased with «resume» count? The audit rows still show them.
5. Should a contact whose only message is «إيقاف» still become a lead with a salesperson?
6. Does the person get an automatic answer that confirms the stop? None exists today.
7. Does an opt-out also warn staff who send a marketing template by hand in the chat?

## 11. Not verified

- The live values of `WA_TEMPLATE_SYNC` and of `chat_reopen_template`, and the variables of the two approved templates.
- That Kapso always relays Meta's error code and pricing category.
- That a broadcast and the reopen template share Meta's per-person marketing limit. It is likely, both are marketing.

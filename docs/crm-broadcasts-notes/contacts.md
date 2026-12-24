# Map: people and audiences (phase 6, Broadcasts)

Read only. Nothing was run and no database was asked. Phase 5 was read from `origin/feat/crm-deals` (77c1e08c98) and `origin/feat/crm-pipeline-checked` (b36d7f681e); it may still change.

Short names used below:
- `M/` = `packages/db/supabase/migrations/`
- `PAGE` = `M/20261229000150_contact_page.sql`
- `CRM/` = `apps/api/src/modules/messaging/numbers/crm/contacts/`
- `SH/` = `packages/shared/src/messaging/chat/crm/contacts/contracts/`
- `P5/` = `packages/db/supabase/migrations/` on `origin/feat/crm-deals`

## 1. The tables

| Table | What it holds | Evidence |
|---|---|---|
| `contacts` | one row per person; `lead_id`, `guardian_id`, `teacher_id`, each unique | M/20261222000100_crm_conversations.sql:40-55 |
| `contacts.emptied_at` | the person moved to another row; never list it | M/20261229000100_contact_tables.sql:40 |
| `contact_identities` | the numbers; `unique (channel, external_id)`; a WhatsApp one must be E.164 | M/20261222000100_crm_conversations.sql:57-68 |
| `contact_handles` | typed Instagram or Messenger names; `unique (channel, handle)` | M/20261229000100_contact_tables.sql:135-143 |
| `conversations` | one chat per number, with status and assignee | M/20261222000100_crm_conversations.sql:70-84 |
| `thread_summaries` | last message and last inbound, one row per phone | M/20261028000921_thread_summaries.sql:25-40 |
| `tags`, `contact_tags` | tag with `archived_at`; pair key; index `(tag_id, contact_id)` | M/20261229000100_contact_tables.sql:51-74 |
| `custom_fields`, `contact_field_values` | five kinds; the value is text; index `(field_id, value)` | same file:76-105 |
| `contact_views` | a private saved view: `owner_id`, `filters` jsonb | same file:107-116 |
| `contact_merges` | what was merged, with a snapshot | same file:120-133 |

No `broadcasts` or `broadcast_recipients` table exists yet. docs/77 §4 plans `unique (broadcast_id, contact_id)` on recipients (docs/77-crm-into-platform.md:58-97).

## 2. The filters the list has today

One function answers the list: `crm_contacts_page` (PAGE:172-238). The contract is `crmContactFilterShape` (SH/contact-row.schemas.ts:74-83). All filters are joined with AND.

| Filter | SQL | Line |
|---|---|---|
| view `leads` | `k.lead_id is not null and k.guardian_id is null` | PAGE:213 |
| view `guardians` | `k.guardian_id is not null` | 214 |
| view `unowned` | `v.owner_id is null` | 215 |
| view `all` | no condition; an unknown view raises 22023 | 187-189 |
| `tag` (one) | `exists (contact_tags t where t.contact_id = k.id and t.tag_id = p_tag)` | 216-217 |
| `channel` (one) | exists in `contact_identities` or in `contact_handles` for that channel | 218-222 |
| `stage` (one) | `st.stage = p_stage` | 223 |
| `owner` (one) | `v.owner_id = p_owner` | 224 |
| `field` + `value` | exists in `contact_field_values`; no value = any value; equality only | 225-227 |
| `q` name | `k.search_text like '%' \|\| v_fold \|\| '%'` | 228 |
| `q` handle | `h.handle like '%' \|\| v_handle \|\| '%'` | 229-230 |
| `q` number | `i.external_id like '%' \|\| p_digits \|\| '%'` | 231-232 |
| paging | `(last_contact_at, id) < (cursor)`, at most 100 rows + 1 | 233-237 |

How `stage` is worked out (203-212): the best student status of the family, in the order active, pending_renewal, trial, pending_subscription, new, paused, expired, churned, written `student:<status>`.
With no student it is `lead:<status>` of `contacts.lead_id`. With neither it is null.

Always applied, through `crm_contacts_visible(viewer, null)` (PAGE:201):
- `emptied_at is null` (156) and no own number of the academy (158-160).
- The owner is the assignee of the latest chat (147-155).

Not possible today: two tags or two stages, «not», «or», dates, any student or package fact, last message direction, last inbound, lead source, country, opt-out, test account.

## 3. Who may see whom

`crm_contacts_visible(viewer, ids)` decides (PAGE:120-167). It reads the keys itself, so the API cannot widen them.
- No `contacts.read`, or a teacher role: nothing (136-139).
- Admin: every contact (140, 161).
- Sales: also needs `inbox.read` (141). `everyone` is true for sales (62), so they see all contacts, except a teacher with no family and no lead (162).
- The API repeats this and lets in only the admin and sales base roles (CRM/access/crm-contacts-access.ts:13-19, 32-36). An unseen contact is 404 `contact_not_found` (50-54).
- Every contacts route is 404 while `crm_contacts_enabled` is off (CRM/access/crm-contacts-controller.ts:3-7). The SQL functions do not look at the switch.
- Direct table reads by a salesperson are narrower (RLS, M/20261222000100_crm_conversations.sql:124-151).

`broadcast.send` is admin only by default (packages/catalog/src/permissions/catalog.crm.ts:26). An admin sees everyone, so visibility does not cut a broadcast today. It will if the key goes to sales.

## 4. A filter as a set of ids in one statement

**The rules allow it. No function does it today.**
- The page function returns 101 rows at most (PAGE:237).
- Any RPC result is cut at 1,000 rows with no error (packages/db/supabase/config.toml:18, apps/api/src/common/db/read-all.ts:4-5). About 200 ids in a URL already fail (same file:25-26).
- Bulk requests take 100 ids (SH/contact-bulk.schemas.ts:4). «Select all» picks only the rows on screen (apps/staff-web/src/features/messaging/contacts/list/ContactsPage/picks.ts:18-24).

Cost: `crm_contacts_page` already checks visibility for every contact on each page (PAGE:201), so a full set costs about one page read. An e2e test runs a page over 5,000 contacts with a bound of 2 seconds
(e2e/tests/messaging/crm-contacts-page.explain.sql.spec.ts:13, 73-89). The API gives up on a call after 15 s (apps/api/src/common/db/db-timeout.ts:4) and the database cap is at most 20 s
(M/20261123000300_api_statement_timeout.sql:21-41). The real time for 3,000 people was not measured.

Smallest addition:
1. Move the WHERE (PAGE:213-232) and the stage lateral into `crm_contacts_match(viewer, <same args>) returns table (contact_id uuid)`. `crm_contacts_page` then joins it, so there is one set of rules.
2. The audience step calls `insert into broadcast_recipients select … from crm_contacts_match(…)` inside the database. The API gets back counts only, never the ids.
3. Store a copy of the filters on the broadcast. A saved view is private and can change or be deleted (CRM/store/crm-views.repo.ts:20-34).
4. `p_digits` is worked out in the API (`searchDigits`, CRM/list/crm-contacts-list.service.ts:36), so the caller must pass it, or a phone search finds other people.

A saved view holds exactly the list filters: `crmContactFiltersSchema` (SH/contact-views.schemas.ts:6). **Danger:** a stored view that no longer parses is read as
`{ view: 'all' }` (CRM/views/crm-views.mapper.ts:5-9). Good for a list, very bad for a broadcast.

## 5. The four groups of the real campaign

The rules come from facts.md and the campaign's working note (outside the repository). The note's exact rules:
- Finished: a student pending_renewal, expired or churned, or with 2 or more past chargeable lessons, and no running package and no future lesson.
- Tried: a held trial lesson, taken out of the next group.
- Will subscribe: a student pending_subscription or with an unpaid package, or a lead trial_booked or interested_no_slot, or one CRM tag («interested»).
- Never answered: a lead new, contacted or no_reply, our message is the last, older than 2 days.

| Group | Today's filters | What is missing |
|---|---|---|
| Package finished (11) | Partly: `student:pending_renewal`, `student:expired`, `student:churned`, as three lists | all in one, the lessons count, «no running package», «no future lesson» |
| Attended a trial (57) | Nearly: `student:pending_subscription`, `lead:trial_done` | the lesson itself; both statuses can be wrong (below) |
| Said they will subscribe (309) | No. Closest: `student:pending_subscription`, `lead:trial_booked`, `lead:interested_no_slot`, one at a time | the statuses in one, «unpaid package», and the CRM tag (tags are empty) |
| Never answered (1,021) | No. `lead:new`, `lead:contacted`, `lead:no_reply` one at a time, without the message fact | last direction and its age |

None of the four can be picked exactly, and no exclusion of section 6 can be written as a filter.

### Where each missing fact already lives

**Package finished.**
- Status: `PACKAGE_ENDED_STATUSES` = pending_renewal, expired (packages/shared/src/people/students/status-flow/status-flow.ts:15-18).
- The rule behind it: lessons used up or the renewal date passed, and no running paid package (`packageEnded`, `subscriptionEnded`, apps/api/src/modules/finance/subscriptions/student-lifecycle/student-renewal.plan.ts:18-32).
- Numbers: `v_subscription_balance.remaining` with `is_last` (M/20261103001000_ended_lessons_counted.sql:63-115); `v_student_list.has_package` and `package_unpaid` (M/20261005000100_student_list_filters.sql:19-22).
- Smallest addition: `package_ended` = the guardian has a student in the two statuses (or churned, as the campaign did). The «no running package» exclusion does the rest.

**Attended a trial.**
- Tables: `lesson_students` + `lessons` + `schedule_rules`. Rule: `isTrialLesson` and `trialFactsOf` (apps/api/src/modules/finance/subscriptions/trial/student-trial.plan.ts:33-55): rule package `trial`, or
  an imported lesson (no rule, not instant, not a makeup, not chargeable); status completed or late; attendance not absent and not excused.
- The status alone is not enough. `pending_subscription` also comes from a churned student given a new package (status-flow.ts:97-101), and a newly booked trial moves the student to `trial`.
- Phase 5's `crm_pipeline_trials` has the same join, but it starts from leads, skips `converted` leads and needs `pipeline.read` (P5/20261230000100_pipeline_cards.sql:153-187). Copy the join, not the call.
- Smallest addition: `trial_attended_at` = the newest such lesson of the guardian's students.

**Said they will subscribe.**
- A spoken promise is in no table. The nearest facts are: student `pending_subscription`, `v_student_list.package_unpaid` (M/20261005000100_student_list_filters.sql:22), and the lead status. The lead statuses are new, contacted, interested_no_slot, trial_booked, trial_done, converted, no_reply, lost (packages/catalog/src/enums/index.ts:4-13).
- The old migration tool kept non-status CRM tags in `leads.qualification.crm_tags` (tools/migrate/src/map/leads/record.ts:22-54). No app code reads that key. Whether live rows carry it was not checked.
- Smallest addition: `package_unpaid` in the facts function, several stages in one filter, and a tag for the promise itself. The tag needs no code. It needs the CRM tags imported first, or a CSV import with a tag for everyone (SH/contact-import.schemas.ts:93-107).

**Never answered, our message is the last.**
- `thread_summaries.last_direction`, `last_message_at`, `last_inbound_at`, per phone. Newest writer:
  `thread_summary_recompute` (M/20261229000620_thread_summary_ticks.sql:35-83).
- For a person, read all their WhatsApp numbers and take the newest row.
- «Our message is last» and «never wrote at all» (`last_inbound_at is null`) are two different facts. The campaign used the first, older than 2 days.
- A reaction is skipped for the last message (line 50) but counts in `last_inbound_at` (54-61). Someone who only tapped a thumb still reads as «our message is last».
- `lead:no_reply` is set by hand. It is not this fact.
- Smallest addition: the three values per contact.

### One addition gives them all

One set-based function, for example `crm_audience_facts(p_ids uuid[])`, one row per contact:
`package_ended, package_unpaid, trial_attended_at, last_direction, last_message_at, last_inbound_at, running_package, paused, future_lesson, is_teacher, is_staff, is_test, lead_lost, opted_out, send_phone`.
Use it three times: to build a group, to exclude with a named reason, and to re-check before each batch.

## 6. How each word is decided today

| Word | Decided by | Remark |
|---|---|---|
| Active family | No single function. `students.status = 'active'` fills the «مشترك» list (M/20261029000974_guardian_phones_resolvers.sql:64-70) | the list is add only (M/20261025000710_chat_list_auto_rules.sql:3-4), so it also holds past families |
| | `v_student_list.has_package` = lessons left on the newest package | per student |
| | phase 5 `subscribed` = any package not trial and not cancelled (P5/20261230000100_pipeline_cards.sql:96-99) | true for a finished package too |
| Paused course | an open `course_pauses` row, `resumed_at is null` (M/20261028000955_course_pauses.sql:33-40) | `started_at` null = a pause that starts later |
| | also `students.status = 'paused'` and subscription `paused`, set when the pause begins (M/20261229000400_course_lock_order.sql:365-375) | |
| Future lesson | No shared function. Pattern: status scheduled or confirmed and `starts_at > now()` (apps/api/src/modules/messaging/inbox/threads/thread-lessons.ts:9, 57-68) | |
| | trials only: `trial_ahead(students uuid[])` (M/20261025000661_pick_trial_date_guards.sql:87-97) | |
| Teacher | `contacts.teacher_id`, from `teachers.phone_e164` (M/20261222000110_crm_conversation_ensure.sql:30-39) | can be late, see trap 9 |
| Staff | `profiles.role` in admin, teacher, assistant, sales (apps/api/src/modules/people/users/store/user-profiles.repo.ts:8), `profiles.phone_e164` (M/20261001000002_profiles.sql:6) | no link from a contact; the phone may be null |
| Own number | `wa_numbers.display_phone_e164`, enabled or not (PAGE:158-160; `ownPhonesOf`, apps/api/src/modules/messaging/numbers/own/own-numbers.ts:11-14) | already hidden from contacts |
| Test person | `profiles.is_test`, `students.is_test` (M/20261117140100_test_accounts.sql:28-29) | nothing on leads or contacts |
| Lost lead | `leads.status = 'lost'`; it can go back to contacted or converted (packages/catalog/src/enums/lead-transitions.ts:4-13) | an inbound message does not reopen it (apps/api/src/modules/sales/leads/leads.service.ts:40) |
| Left family | `students.status = 'churned'` | |
| Stop word | `leads.follow_up_paused` and `follow_up_paused_by = 'lead'` (apps/api/src/modules/messaging/webhook/inbound/webhook.quick-reply.ts:74-77, 101-103) | only on a lead; see trap 6 |
| Do not message | nothing exists | two families need it |

## 7. How a phone finds its records

- `crm_phone_links(phone)` looks in `guardian_phones`, then `teachers`, then `leads` (M/20261222000110_crm_conversation_ensure.sql:30-39). It does not read `profiles` or `leads.converted_guardian_id`.
- `crm_contact_ensure(phone)` finds or makes the person and moves the number to them. Another guardian or teacher gets a contact of their own (newest body: M/20261229000120_contact_ensure.sql:77-126).
- `crm_contact_link` adds the links. A second number's lead is not linked when the contact already has a lead: `coalesce(c.lead_id, …)` (M/20261222000110_crm_conversation_ensure.sql:61-62).
- Leads and guardians who never wrote also have a contact and a closed chat (M/20261229000130_contact_backfill.sql:38-64). Triggers on `guardian_phones` and `leads` keep it so
  (114-127). `teachers` has no such trigger (M/20261229000620_thread_summary_ticks.sql:13-14).

### The three phone cases

**Two contacts with one phone.** Cannot exist: `unique (channel, external_id)`. The number moves, and the emptied contact gets `emptied_at` (M/20261229000120_contact_ensure.sql:47-75). The same person can still
be two contacts with two numbers until someone merges them.

**One contact with two phones.** Normal. Each number has its own chat and summary. Nothing on the contact says which is the main one. The page orders numbers by age (PAGE:193). The main number is only in
`guardian_phones.is_primary` (M/20261029000973_guardian_phones.sql:34-44). `guardian_phones.student_id` set means it is a **child's own** number (M/20261117090100_student_own_phone.sql:52-59), and it is one of the
family's numbers. Phase 5 picks a number with `order by external_id limit 1` (P5/20261230000140_deal_cards.sql:80-82), which is no rule for sending.

**No WhatsApp phone (Instagram only).** Only a `contact_handles` row; no identity and no chat. `phones` is `{}` and `channels` has no whatsapp (CRM/access/crm-contact-row.mapper.ts:20-25). The filter
`channel = 'whatsapp'` leaves them out. The bulk list action skips them with `no_chat` (CRM/bulk/crm-bulk-list.service.ts:11-13, 33). A broadcast should do the same, with a counted reason.

## 8. What phase 5 adds

- No new lead status and no new contacts filter. Stages are still the 8 lead statuses.
- `crm_pipeline_cards`: per lead, the family (also through `converted_guardian_id`), `subscribed`, last direction, last inbound, follow-up pause (P5/20261230000100_pipeline_cards.sql:45-151). It is built for
  a board page, not for a set of contacts.
- `pipelines`, `pipeline_stages`, `deals(contact_id, stage_id)` (P5/20261230000130_pipeline_tables.sql:18-59). A custom stage such as «promised» could mark group 3, but only while custom pipelines are used.
- New bodies of `crm_contacts_merge` and `crm_contact_absorb` that also move deals (P5/20261230000170_contact_deals.sql:21-132). Phase 6 must start from these.
- `crm_pipeline_name(name, read)`: a name with 7 or more digits is not a name (P5/20261230000100_pipeline_cards.sql:37-43). Useful for the first-name variable.

Phase 6 needs none of the board functions. It depends only on the two bodies in file 170.

## 9. Traps

1. An RPC answer is cut at 1,000 rows with no error. Insert recipients inside the database.
2. An unreadable saved view becomes «everyone». For an audience it must be refused.
3. These also filter nothing: a `value` without a `field` (PAGE:225), and a search that folds to nothing (PAGE:184, 228).
4. `stage` is the best student only. A family with one child paused and one pending_renewal reads pending_renewal. Exclusions must look at every student.
5. Phase 5's `subscribed` means «ever bought», not «running». Used as an exclusion it removes the whole first group.
6. The stop word is stored on a lead only. A guardian with no lead is never recorded (the webhook makes no lead for a guardian or teacher:
   apps/api/src/modules/messaging/webhook/inbound/webhook.inbound.store.ts:54-55). A resume by staff wipes it (apps/api/src/modules/sales/leads/lead-profile.service.ts:49-57).
7. Look up opt-out and lost by every phone of the person in `leads.phone_e164`, not by `contacts.lead_id`. A second or merged lead is not linked.
8. A lead who bought with another phone stays a separate contact. Follow `leads.converted_guardian_id`.
9. `contacts.teacher_id` can lag: a teacher added for a phone that already chats is linked by the next message. Check `teachers.phone_e164` too. Check `profiles.phone_e164` for staff.
10. Never send to a number whose `guardian_phones.student_id` is set. `phones[0]` is the oldest number.
11. The last message can be queued, failed or an automatic reminder; the summary takes any status (M/20261229000620_thread_summary_ticks.sql:47-52). A broadcast itself makes «our message is last» true for
    everyone it reached, so «not messaged in the last N days» is needed with it.
12. Replies that exist only in the old CRM are not all copied yet (docs/77-crm-into-platform.md:221-244). Such a person looks silent.
13. A merge deletes the merged contact (M/20261229000165_contact_merge.sql:102) and an absorb empties one. Both must move `broadcast_recipients`, and may hit `unique (broadcast_id, contact_id)`. Also keep one
    row per phone, or two contacts that meet later could each be sent to.
14. The re-check before a batch must not run as the sender through `crm_contacts_visible`. If their role or key changes, it returns nobody.
15. `crm_contacts_enabled` may be off while broadcasts are on. Use the SQL and the repo, not the contacts routes, which answer 404. The same holds for saved views.
16. `crm_contacts_tag` writes one event per person (M/20261229000160_contact_writes.sql:46-70), so tagging a group of 1,000 makes 1,000 events. The API takes 100 ids a call.
17. An archived tag still matches the tag filter (PAGE:216-217), though the row hides it (197-199).
18. A first message opens a closed, never used chat, and a message with `created_by` turns «pending» into «open» (M/20261229000140_contact_status_follow.sql:47-51, 63-65). A broadcast could fill the open inbox
    and hide people who wait for an answer.
19. `display_name` can be null or a phone number. The name variable needs its fallback.

## 10. Only a person can decide

1. A family with two numbers: the main one, or the one they last wrote from?
2. How is «said they will subscribe» recorded from now on: a tag, or a custom pipeline stage? Are the CRM's tags imported before phase 6 for it? docs/77 §9 puts them at the very end.
3. What makes a family «running»: an active student, or lessons left? An unpaid package too?
4. Does a stop word from one number stop every number of that person?
5. Does the do-not-message mark go on a person or on a number? Staff and test numbers need it too.
6. Is «never answered» «our message is last», as in the campaign, or «never wrote at all»?

## 11. Not checked

- The time of a full set on real data, and whether live leads carry `qualification.crm_tags`.
- The design board draws the message step only; the audience step has no drawing (docs/design/crm/Broadcast.dc.html:31, 67-68).
- Phase 5 files 150 and 160 were not read in full.

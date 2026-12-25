# 77 · The CRM inside the platform: build plan (phase 5, pipelines and deals)

> Executors: build task by task, test first (rule 14); steps use checkboxes. Read the design
> (`docs/77-crm-into-platform.md` §4, §5, §8, §11), the phase 2 and phase 3 plans
> (`docs/77-crm-inbox-plan.md`, `docs/77-crm-contacts-plan.md`) and the boards
> `docs/design/crm/Pipeline.dc.html` and `PipelinePhone.dc.html` first. Layout follows the boards;
> where a board shows data the platform does not hold, this plan wins. It builds only §11 item 5.
> Code references: `api/` = `apps/api/src/modules/`, `web/` = `apps/staff-web/src/`,
> `phone/` = `apps/staff-mobile/src/`, `mig/` = `packages/db/supabase/migrations/`.

**Goal:** «مسار المبيعات» on web and phone behind `crm_pipeline_enabled` (exists, default off):
every lead as a card in its stage, moved by drag or by «نقل إلى…», where a move can never fake a
booking, a subscription or a payment. Then the second stage source: custom pipelines with simple
deals.

**Architecture:** two parts, one PR. **Part A** is complete alone: the stages are the 8 lead
statuses. One RPC answers the board, the counts and each stage's list from `leads` joined to the
chat's owner and last message. One pure function, `boardMove`, judges every move. Only the server
runs it: each card carries its answers, and the move request runs it again on fresh facts. A second
RPC writes the move and its audit row together. One trigger on `leads` emits `lead.status_changed`,
so the board follows every writer. **Part B** adds the setting `crm_pipeline_source`, the tables
`pipelines`, `pipeline_stages` and `deals`, and the same screens over them.

**Tech:** as in phase 2. No new dependency on web or phone.

## What it needs from phase 3 (confirm before Task 2)

Phase 3 not on develop: stop and build nothing. Else first write its real names into this plan, with
the component its contacts page shows when off. A single piece missing is one of two cases:

- **Part A uses** a contact for every lead with a phone, the owner rule for a contact with several
  chats (the owner of the latest one), and the web and phone gate states (loading, on, off, error).
  Missing: show the owner of the chat on the lead's own number, leave out the «رقم آخر» mark, and
  say so in the PR.
- **Part B uses** contact visibility and contact owner in SQL, answering whatever
  `crm_contacts_enabled` says, and the merge, orphan and snapshot functions, which it replaces so
  deals follow. Missing: stop Part B, ship Part A alone, and name the missing piece in the PR.

Phase 3 is merged (PR #1621). Its real names, confirmed on develop at `8871f0b2`:

- **A contact for every lead and family:** the triggers `leads_crm_contact` and
  `guardian_phones_crm_contact` (`mig/20261229000130_contact_backfill.sql`) call
  `crm_contact_ensure(phone)` (newest body `mig/20261229000120_contact_ensure.sql`), which writes
  the contact, its WhatsApp `contact_identities` row and the chat's `contact_id`.
- **The owner of a contact with several chats:** the assignee of its latest chat, the lateral join
  in `crm_contacts_visible` (`mig/20261229000150_contact_page.sql`): `order by
  ts.last_message_at desc nulls last, cv.created_at desc, cv.id desc limit 1`.
- **Who sees which contact:** `crm_contacts_visible(viewer, ids)` returns `contact_id, owner_id,
  last_contact_at, has_chat`; it reads no switch, asks for `contacts.read`, refuses only the
  teacher base role, and asks everyone but the admin for `inbox.read`. The role inputs come from
  `crm_inbox_scope(viewer, as_role)` (`role_id, base, can_read, everyone, claim, phones`) and
  `crm_inbox_holds(role_id, key)`. Neither answers by the contacts switch.
- **Merge and orphan:** `crm_contacts_merge(kept, merged, by)` (newest body
  `mig/20261229000165_contact_merge.sql`) locks every phone with `(850, hashtext(phone))`, locks
  both contacts `for update`, writes its snapshot in `contact_merges` and deletes the merged row;
  `crm_contact_absorb(old, new)` (newest body `mig/…120`) keeps the old row and sets `emptied_at`.
- **Gates:** web `useContactsOn()` and `contactsNavCan` (`web/features/messaging/contacts/api`),
  wrapped in `SectionShells.tsx`; the page shows `ContactsOff`, which is
  `<FormAlert>{t.common.notFound}</FormAlert>` (not exported, so the pipeline renders that line
  itself). Phone `useContactsAccess()` (`phone/inbox/leads/crm/contacts/use-contacts-access.ts`):
  `crmSectionOn(usePublicConfig(), 'contacts')` plus the viewer's keys. Api `CrmGateModule`,
  `@CrmSection(section)` and `CrmSectionGate` (`api/messaging/numbers/crm/gate`), not yet exported
  from `numbers/index.ts`: this phase adds that export.

Every piece is present, so no fallback applies.

## Moving a card on lead statuses (decided)

`LEAD_TRANSITIONS` (`packages/catalog/src/enums/lead-transitions.ts:4-13`) stays the base table and
is not edited. `boardMove(from, to, facts)` answers `current`, `free`, `confirm`, `action` or
`refused`, with a reason code. The first rule that matches wins:

1. The same stage: `current`.
2. From مشترك: refused, `converted_fixed`.
3. To جديد: refused, `new_is_automatic`.
4. From عميل مفقود to anything but تم التواصل: refused, `contact_first` (also to مشترك, which the
   table allows). Both apps already hide booking and subscribing for a lost lead
   (`web/features/messaging/inbox/composer/components/QuickActions.tsx:39-41`,
   `phone/inbox/subscription/subscription-words.ts:101-104`).
5. Any other move the table lacks: refused, `not_from_here`. Today exactly ten pairs: جديد, تم
   التواصل, مهتم بدون موعد and لم يرد → حضر الحلقة التجريبية; مهتم بدون موعد, حجز حلقة تجريبية and
   حضر الحلقة التجريبية → تم التواصل; حجز حلقة تجريبية → مهتم بدون موعد; حضر → لم يرد; حضر → حجز
   حلقة تجريبية. لم يرد → حجز حلقة تجريبية is in the table (PR #1620): rules 6 and 7 answer it.
6. The lead's family already has a package, and the target is مهتم بدون موعد, لم يرد, حجز حلقة
   تجريبية or مشترك: refused, `already_subscribed`.
7. Then by target:
   - تم التواصل: free.
   - مهتم بدون موعد, لم يرد: a trial ahead is refused, `trial_ahead`; a follow-up that would go out
     is confirm, `follow_up`; else free.
   - حجز حلقة تجريبية: free when a real trial is already ahead; a teacher's number is refused,
     `teacher_number`; else action, `book_trial`.
   - حضر الحلقة التجريبية: `ahead` is refused, `trial_not_yet`; `attended` and `awaiting` are free;
     `missed` is refused, `trial_not_held`; `none` is confirm, `no_trial_found`.
   - مشترك: a teacher's number is refused, `teacher_number`; else action, `subscribe`. Never free.
   - عميل مفقود / اعتذر: a trial ahead is refused, `trial_ahead`; else confirm, `lost`.

An `action` writes nothing. The booking moves the card itself, and only while the lead is still
where it was (`mig/20261219000700_course_start_back.sql:252-259`); a subscription does the same
(`api/finance/subscriptions/student-lifecycle/lead-conversion.ts:18-31`).

### What an action opens

| The lead's number | A trial | A subscription |
|---|---|---|
| no family | admin: the wizard; sales: the register dialog | admin: the wizard; sales: the chat |
| a family | the chat | the chat |

- Every platform booking creates or links a family (`mig/20261219000700…:162-171,256-258`), so most
  cards in the two trial stages have one. A new-student wizard there would make a second child
  under whoever booked, and commission follows `students.brought_by`
  (`mig/20261006000270_assistant_students.sql:21-23`). Today's screens refuse it too
  (`web/features/messaging/inbox/sales/sales-register.ts:6-7`,
  `phone/inbox/leads/sales/register-href.ts:5-7`).
- The chat already has the right button for each child and each role: web `SubscribePanel` (the
  admin) and `use-sales-family-actions.tsx` (sales), phone `subscribeAction` and `SalesTrialPills`.
  The admin's new trial date is in the child's file, one tap from the chat. So the card carries no
  child's name, only `family: none | family | teacher` and `subscribed`.
- A new trial date for a child moves no lead: it refuses a `leadId`
  (`api/teaching/booking/trial-date/trial-date.target.ts:14-18`). The words tell the person to move
  the card afterwards; that move is then free, because a trial is ahead.
- `family` comes from the same path as the trial below and wins over `teacher`, as in
  `crm_phone_links`. `subscribed` is a child with a subscription that is not `trial` or `cancelled`.
- The server names what opens, by base role and key. Every action needs `inbox.read` (the number or
  the chat), else `no_number`; the wizard also needs `booking.write`, else `no_right`.

### The facts

- **Finding the trial:** lead → `converted_guardian_id`, else `guardian_phones` by the lead's phone
  → students → lessons. This also finds a trial booked without the lead. The RPC reads
  trial-shaped lessons only, with the predicate of
  `mig/20261015000442_student_statuses_reclassify.sql:14-20` in its `where`, and skips leads in
  مشترك. `StudentTrialRepo.lessonsOf` does not serve: it reads no times.
- **The trial state** reuses `trialOutcome` and `upcomingTrial`
  (`packages/shared/src/people/students/trial-dates.ts:37-56`), first match wins: any `upcoming` →
  `ahead`; any `attended` → `attended`; any `awaiting` → `awaiting`; any `absent` or `cancelled` →
  `missed`; else `none`. A `moved` lesson is skipped. So a lead who attended one trial and had a
  second one cancelled has attended.
- A lesson is `awaiting` from its start. Until its end the card still shows its time; only after
  `ends_at` does it ask «انتهت الحلقة. هل حضر؟».
- **Why a trial ahead refuses:** lesson reminders read the lesson, never the lead
  (`api/messaging/whatsapp/sender/send-stale.ts:34,46-51`), so the family would still be reminded,
  and a «لم يرد» lead would be offered slots. The words say to cancel it. They do not suggest a new
  time: that is a new trial ahead, so the move stays refused, and it messages the family. Sales may
  cancel (`docs/16` row 37).
- **The follow-up warning:** مهتم بدون موعد and لم يرد start an automatic WhatsApp message
  (`packages/shared/src/messaging/lesson/timing/timing.ts:14-43`; the job runs every 5 minutes).
  Call `nextFollowUpAt({ ...lead, status: to }, hours)`: with the lead's current status it answers
  null. The hours come from one exported reader, taken out of the job
  (`api/messaging/follow-ups/follow-ups.job.ts:75-78,94-101`) and used by the job and the board. It
  answers null when automatic messages or the rule are off; the reader in
  `lead-profile.service.ts:66-71` checks neither. No warning then, nor when paused or all sent.

## Who is on the board, who owns, who moves (decided)

- One card per `leads` row; the academy's own numbers are hidden as in the leads list
  (`api/sales/leads/leads.repo.ts:121-129`). A lead with no chat shows «بلا مسؤول». A family
  appears only through its lead. A contact with no lead, and a job applicant, are not on the board.
- After a merge both lead rows stay, so both cards stay. A card is marked «رقم آخر للشخص نفسه» when
  lead phone → `contact_identities` → contact ends at a contact whose `lead_id` is set and is
  another lead. No contact, or a contact with no lead: no mark.
- The owner shown and filtered is the chat's owner (`conversations.assignee_id`), never
  `leads.assigned_to` (commissions). The board only shows it; assigning stays in the inbox. The
  lead cards read it themselves with phase 3's order: lead phone → `contact_identities`
  (whatsapp) → that contact's conversations left join `thread_summaries`, the lateral join of
  `crm_contacts_visible`; with no identity, the conversation whose `external_id` is the lead's
  phone. `crm_contacts_visible` serves deals only: it returns nothing without `contacts.read`.
- Filter «المسؤول»: الكل, عملائي, بلا مسؤول, a person. It opens on «عملائي» for sales and «الكل»
  for the admin, the same on web and phone, so one person sees the same counts on both. While the
  inbox and contacts switches are both off nobody can assign, so the filter, the owner's initial
  and «بلا مسؤول» are hidden and everyone sees all.
- Seeing: `pipeline.read` and the admin or sales base role, checked in SQL and in Nest. Every
  pipeline and deal RPC reads `crm_inbox_scope(p_viewer, null)` and returns nothing unless `base`
  is admin or sales and `crm_inbox_holds(role_id, key)` holds; `crm_contacts_visible` alone would
  let an assistant-based role with the keys through. Sales see
  every lead, as they already see every chat (`mig/20261227000130_inbox_page.sql:52-111`). A
  teacher or an assistant is refused whatever their keys say.
- Moving: `pipeline.move`. By default any sales person moves any lead. While the academy enforces
  ownership (`SalesOwnershipRule.enforced()`, `api/sales/sales/rule/sales-ownership-rule.ts:27-29`)
  a viewer whose base role is sales moves only leads with her own `leads.assigned_to`, else 403
  `not_your_lead`. The rule itself checks no role, so the board does: the admin is never locked.
- `locked` is computed from the row's `assigned_to` and `enforced()`, not from `scope()`, which
  reads all her leads, families and students. It has two reasons: another owner, or no owner yet.
  The sales owner is not the chat's owner, so a card under «عملائي» can be locked.
- Without `pipeline.move` the button, the drag and the subtitle are absent. A locked card keeps its
  button; the dialog then shows one sentence and no stages, and the card cannot be dragged.

## The card (decided)

- Line 1: the lead's name, else the family's. No name: the number, only for a viewer with
  `inbox.read`; else «عميل بلا اسم». SQL returns `phone` null without that key. Beside it: the
  owner's initial or «؟», the channel (واتساب for every lead until phase 4) and the age of the last
  message, counted from the answer's `server_now`.
- The age and the order come from `thread_summaries.last_message_at`, else `leads.last_inbound_at`,
  else `created_at`. The lead's own column stops once its number belongs to a family
  (`api/messaging/webhook/inbound/webhook.inbound.store.ts:45-62`).
- Line 2: the goal the chat recorded (`leads.qualification.goal`,
  `packages/shared/src/sales/qualification-form.ts:18`) for a viewer who may already read it
  (`leads.read`, or the lead's sales owner); else the last message as the inbox list shows it
  (`inbox.read`, through `shownBody`); else nothing.
- Last line, the first that applies: in حجز حلقة تجريبية the trial's time, «انتهت الحلقة. هل حضر؟»,
  «حضر الحلقة», «لم تُعقد الحلقة» or «لا حلقة تجريبية قائمة»; in the two follow-up stages the next
  follow-up's time or «المتابعة متوقفة»; else «بلا مسؤول».
- Spoken names: the initial is «المسؤول: {name}» or «بلا مسؤول»; the button is «نقل {name} إلى
  مرحلة أخرى»; each column is a section named by its stage and count.
- **Left out, no source:** the package and its lesson count («باقة الحفظ · 8 حلقات»), a typed next
  step («إرسال الأسعار») and the time in a stage.
- «المحادثة» opens the chat, for a viewer with `inbox.read`.
- Stage names are today's `enums.leadStatus` words, not the board's shorter ones: one name per
  status. Column headings and stage chips show the mark from `leadStatusStyle`
  (`packages/money/src/status-style/status-style.ts:43-52`), a shape as well as a colour.

## The screens (decided)

- **The URL** holds `?tab=board|list&stage=&owner=`. No tab: the board. No stage or an unknown one:
  the first stage, in `LEAD_STATUSES` order, that has a card, else «جديد». No owner: the role's
  default; «الكل» is written as `owner=all`.
- **The board** is the page's single fill box (docs/66 §1.2) and reuses `TableBox`
  (`web/components/data-table/TableBox.tsx`): on a tall window one box scrolls both ways, the stage
  headings stay pinned inside it, and the columns stretch to one height, so every stage takes a drop
  at any row. On a short window it flows with the page and scrolls only sideways. Do not put a
  `ScrollX` inside it: a second scroll container would unpin the headings.
- **The list tab** shows stage chips with counts at every width (kit `Tabs` on web, `FilterPills` on
  the phone) and the same card, one a row. Under 768 px (`useNarrow`) the web shows only this; the
  two tabs are hidden and `tab` stays in the URL, unread.
- One RPC, `crm_pipeline_cards`, numbers the cards of each stage and counts the stage in the same
  query, so a count always equals its rows. A column shows its first 10 cards and «عرض الكل ({n})»,
  which opens the list on that stage; only the list pages, by keyset (`last_at desc, id desc`).
- **States on both apps:** a loading skeleton; an error with retry; an empty stage; an empty board
  because of «عملائي», with a button to show all; on the phone also today's «آخر تحديث {time}» line
  over a saved list.
- **Phone:** a view «مسار المبيعات» inside «المحادثات», with the owner button «المسؤول: {value}» at
  the end of the stage row (it opens the kit `Sheet`). The tab and the view also open for a viewer
  with `pipeline.read` and no `inbox.read` or `leads.read`; then this view stands alone.
- **Switched off:** the nav entry and the view are hidden; a saved link shows what phase 3's
  contacts page shows when off and makes no pipeline request; no landing page picks the pipeline.
- **Nav:** right after «جهات الاتصال», in the admin's التواصل group and in the sales list.

## Moving without dragging (decided)

- Every card a viewer may move has a visible «نقل إلى…» button. It opens a `Dialog` on web and the
  kit `Sheet` on the phone with all 8 stages. An open stage is a button; an action also says what it
  opens. A closed stage, and the current one, is a plain row with its reason as text, not a disabled
  button, so a screen reader reads it in order.
- A confirm replaces the stage list inside the same dialog or sheet (the kit's `InlineConfirm`),
  with «تأكيد النقل» and «رجوع». Never a dialog over a dialog.
- Dragging is the browser's own, on the wide web board only, with no new dependency; a drop that is
  not `free` opens the same dialog on that stage. Not the kit's `RowMenu`: its popover would be cut
  inside the scroll box.
- The card dims until the server answers; no early move, no undo (most moves have no way back in
  the table) and no bulk move.
- After a move, a `Toast` on web says it, with «عرض» to that stage's list; on the phone the kit
  `Notice`, read out with `announceForAccessibility` as
  `phone/ops/notif-rules/hooks/use-catalogue-toggles.ts:16` does. Focus goes to the moved card if it
  is on screen, else to the next card of the old stage, else to that stage's heading or chip.
- Closing the dialog without a move returns focus to the button that opened it.

## Races and events (decided)

- The move sends `{from, to, confirmed}`. Already in `to`: 200, no audit row, no event. Somewhere
  else: 409 `stage_changed` with the current stage, and the app reloads. An action or a refused
  move: 409 `move_refused` with its reason. A confirmation the person did not see: 409
  `needs_confirm` with its reason, and the app shows it.
- `crm_lead_move(p_lead, p_from, p_to, p_actor)` updates the row where the status is still `p_from`
  and inserts today's audit row, plus `via: 'pipeline'`, in one transaction; null when the row moved
  meanwhile. It refuses to write `converted` at all. `LeadsService.changeStatus` stays as it is: it
  writes the audit row in a second request (`api/sales/leads/leads.service.ts:96-106`), so a failure
  between the two would move a lead that no audit row names.
- `lead.status_changed {lead_id, from, to}`, from one trigger on `leads` (insert, where `from` is
  null; update of `status` when it differs), only while the switch is on. Its function has two
  guarded blocks, each turning any error into a warning as
  `mig/20261227000110_inbox_status.sql:46-49` does: `enqueue_domain_event` first, then the broadcast
  that `crm_inbox_tell` sends (`mig/20261227000140_inbox_writes.sql:70-79`). So it can never stop a
  message, a booking or a subscription, and a failed broadcast keeps the outbox row. At most one
  event per change: none if the outbox itself fails.
- Installed phones ignore an unknown kind
  (`packages/client-core/src/messaging/templates/crm/inbox/crm-inbox-live.ts:46-51`). Phase 7
  listens to it. An automation that must run with the pipeline off widens the check then.
- `lead.status_changed`, `conversation.assigned` and the inbox channel's existing `list` signal make
  the pipeline reads stale, with that signal's 3 s throttle, so a client who just wrote rises to the
  top of the stage. Trial lines have no event: they refresh on focus and after a refused move. A
  viewer without the inbox channel refreshes on focus.
- A lead turned into a job applicant is deleted (`api/sales/leads/leads.service.ts:116-137`) with no
  event: its card goes at the next read, and moving it before then answers 404 and reloads.
- Fine at about 1,500 people, since it sorts by a time read from another table. Past about 20,000
  leads, store that time on the lead.

## Words (decided)

On the page:

- Heading, nav entry and phone view: «مسار المبيعات», one name everywhere. Tabs: «لوحة», «قائمة».
- Subtitle, for a viewer who may move: «انقل البطاقة إلى مرحلة أخرى. بعض المراحل تفتح الحجز أو
  الاشتراك أولًا.» The board's own line promises that every drag updates the status, which is
  untrue.
- Note: «المراحل هنا هي حالات العملاء نفسها.» With `settings.write` and Part B, also «يمكن تغيير ذلك
  من «أقسام التواصل».» On custom pipelines instead: «نقل الصفقة لا يغيّر حالة العميل.»
- The «المسار ▾» control is absent on lead statuses: there is only one.
- Empty stage: «لا أحد في هذه المرحلة الآن.» Empty «عملائي»: «لا عملاء مسندون إليك.» with «عرض
  الكل».
- Loading failed: «تعذّر تحميل مسار المبيعات.»

Refused:

- `converted_fixed`: «هذا العميل مشترك، وتُدار حالته من ملف الطالب.»
- `new_is_automatic`: «تبدأ هذه المرحلة وحدها عند أول رسالة.»
- `contact_first`: «انقله إلى «تم التواصل» أولًا.»
- `not_from_here`: «لا يُنقل إلى هذه المرحلة من مرحلته الحالية.»
- `already_subscribed`: «لهذا العميل اشتراك مسجل، ويُدار من المحادثة.»
- `teacher_number`: «هذا رقم معلم، فلا حجز له ولا اشتراك.»
- `trial_ahead`: «له حلقة تجريبية {day} الساعة {time}. ألغها أولًا.»
- `trial_not_yet`: «لم يحن موعد الحلقة التجريبية بعد: {day} الساعة {time}.»
- `trial_not_held`: «لم تُعقد الحلقة التجريبية.»
- `no_right`: «لا تملك صلاحية هذا الإجراء.»
- `no_number`: «رقم هذا العميل مخفي عنك، فلا يمكن فتح هذا الإجراء.»

Confirm:

- `follow_up`: «سترسل المنصة رسالة متابعة تلقائية على واتساب {when}.» {when} is «خلال دقائق» when
  the time has passed.
- `no_trial_found`: «لا نجد حلقة تجريبية مسجلة لهذا العميل. هل حضرها؟»
- `lost`: «سيُنقل العميل إلى «عميل مفقود / اعتذر» وتتوقف المتابعة التلقائية. يمكنك إعادته لاحقًا إلى
  «تم التواصل».»

Actions:

- The wizard or dialog, trial: «فتح حجز الحلقة التجريبية»; subscription: «فتح تسجيل الاشتراك». Under
  both: «تنتقل البطاقة وحدها بعد الحفظ.»
- The chat, trial: «هذا الرقم لعائلة مسجلة. احجز الموعد من المحادثة، ثم انقل البطاقة إلى هنا.»
- The chat, subscription: «يُسجَّل الاشتراك من المحادثة.» The button of both: «فتح المحادثة».

Results and errors:

- Moved: «نُقل {name} إلى «{stage}».»
- 409 `stage_changed`: «تغيّرت مرحلة هذا العميل إلى «{stage}» قبل قليل.»
- 404: «لم يعد هذا العميل في المسار.»
- Offline or a failed request: «تعذّر النقل. تحقق من الاتصال وحاول مرة أخرى.»
- Locked, another owner: «مسؤول المبيعات عن هذا العميل شخص آخر.» No owner: «لا مسؤول مبيعات لهذا
  العميل بعد.»
- 409 `pipeline_missing`: «أنشئ أولًا مسارًا فيه مرحلة واحدة على الأقل.»
- 409 `stage_not_empty`: «في هذه المرحلة صفقات مفتوحة. انقلها أولًا.»
- 409 `pipeline_in_use`: «هذا آخر مسار قيد الاستخدام. أضف مسارًا آخر أو غيّر مصدر المراحل أولًا.»
- 409 `source_changed`: «تغيّر مصدر المراحل، فأُعيد تحميل الصفحة.»
- 403, deals without `contacts.read`: «تحتاج الصفقات إلى صلاحية «عرض جهات الاتصال».»

## Custom pipelines and deals (decided, Part B)

- `crm_pipeline_source`: `lead_status` (default) or `custom`; an owned setting beside the switches,
  changed on «أقسام التواصل» with `settings.write` and audited. `custom` is refused (409
  `pipeline_missing`) until a pipeline has an active stage. Changing it touches no other row: deals
  are hidden on lead statuses and come back as they were. A request for the source not in use is 409
  `source_changed`.
- A deal has a title, a stage and a contact. No money, no won or lost, no owner of its own: it
  shows its contact's chat owner. Prices and payments already live in subscriptions.
- **Who:** seeing a deal needs `pipeline.read` and `contacts.read`; creating or moving one and the
  dialog's contact search need `pipeline.move` and `contacts.read`. SQL checks both whatever
  `crm_contacts_enabled` says, through `crm_contacts_visible`, so a sales viewer without
  `inbox.read` sees no deals. Without `contacts.read` the deal routes answer 403, and the page and
  the source choice say why.
- `deals.contact_id` is `on delete set null`, as `conversations.contact_id` is
  (`mig/20261222000100_crm_conversations.sql:74`), as a safety net for a merge, the only thing that
  removes a contact. What matters more: whenever phase 3 empties a contact (a merge, or a lead that
  becomes a family), its deals move to the receiving contact in the same transaction, and the
  snapshot lists them. A deal left on an emptied contact would vanish from the board. A deal with no
  contact is shown to the admin only.
- A deal moves freely between the stages of its pipeline, by compare-and-set with its audit row and
  `deal.stage_changed {deal_id, from, to}` in one transaction (`from` null when created). It never
  touches a lead, a booking or a message, and a booking never moves a deal.
- **The deal card:** the title and the owner's initial; the contact's name, the channel and the age
  of the last message; «بلا مسؤول» when nobody owns the chat.
- «صفقة جديدة» and «+ إضافة» exist only on custom pipelines and open one dialog: a contact the
  viewer may see, a title, a stage. On lead statuses they are absent: a card there is a lead, and a
  lead starts with a message. Neither creates a lead or sends anything.
- Pipelines and stages (`pipeline.manage`, web only): add, rename, archive, and order with «أعلى»
  and «أسفل» buttons of 44 px. A stage with open deals is not archived (`stage_not_empty`), nor the
  last usable pipeline while the source is custom (`pipeline_in_use`). The tables take the old CRM's
  2 pipelines and 10 stages unchanged; it holds no deals.
- The three tables have RLS on, no policy, and `revoke all` from `anon` and `authenticated`, as
  `domain_events` has (`mig/20261123000100_domain_events_outbox.sql:40-41`): every read goes through
  a `service_role` RPC, so no token reads a deal past the Nest guard.

## Global constraints

- CLAUDE.md rules 1–25, as in the phase 2 plan: file, line, function and parameter caps, no `any`,
  no suppressions, zod at every boundary, lookup tables, kits and tokens only, server time only.
- Switch off: every new route answers 404, nothing new is shown, no existing route, query or screen
  changes. `PATCH /leads/:id/status` keeps its behaviour and its key, `leads.write`.
- Expand only. Migrations `20261230000100`–`199`, or the first free day after phase 3's real range;
  each with `lock_timeout`, a MANUAL ROLLBACK header and safe to run twice.
- Mobile is JS only (OTA). The family app is untouched.
- **Green on a draft PR** means the PR's own run (lint, types, unit and text tests, guards, folder
  cap) AND a hand-started full run, `gh workflow run ci.yml --ref feat/crm-pipeline`, which runs
  every SQL and browser spec even on a draft. Start it after the DB task, before Part B and before
  the last push. It does not run the folder cap or compare baselines, so both runs must be green.
  Unit tests still cover what needs no database: the move rules, the trial states, the schemas,
  the guards per role. If Part B cannot be finished green, a revert commit takes it out.

## Review focus

1. No pipeline route writes مشترك, and none writes حجز حلقة تجريبية without a real trial ahead: not
   from a drag, a dialog or a raw request.
2. A literal 8 × 8 table × the trial states × the follow-up states × family and package gives the
   answer of the numbered rules above.
3. No card with a family opens a new-student wizard, on web or phone, for the admin or sales.
4. Two people move one card: one change, one audit row, at most one event; the other is told the new
   stage. A failing audit insert leaves the status as it was.
5. A viewer without `inbox.read` gets no number, not even as a name.
6. A failing trigger leaves an inbound message, a booking and a subscription whole.
7. Turning the switch or the source back loses nothing. No answer holds money, and a teacher gets
   nothing at all.

---

### Task 1: Plan (this file)

- [x] Commit `docs(repo): plan phase 5 of the crm pipelines and deals`.

## Part A: the board on lead statuses

### Task 2: DB (expand only)

**Files:** `mig/20261230000100_pipeline_cards.sql` (`crm_pipeline_on`, `crm_pipeline_cards`,
`crm_pipeline_trials`), `…110_lead_status_event.sql` (`crm_pipeline_send`, the trigger
`leads_pipeline_event` shaped as `crm_contacts_record_follow`), `…120_lead_move.sql`
(`crm_lead_move`, a leaf: one plain compare-and-set update of `status` only, no `for update`, no
lock 850); `packages/db/src/types.ts`; `migration()` and `functionBody()` move from the contacts
tests to `apps/api/src/common/db` beside `repo-paths.test-util.ts`;
text tests in `api/sales/pipeline/tests/`; `e2e/tests/sales/crm-pipeline*.sql.spec.ts`; the pin for
`crm_pipeline_enabled` in `packages/settings/src/seed/sql-defaults.migration.test.ts` (its first
SQL reader).

- [x] Failing text tests: `lock_timeout`, rollback header, `search_path`, revokes, both exception
  blocks.
- [x] Failing SQL specs: per role × key; teacher and assistant refused; counts equal rows per
  filter; keyset with equal times; own numbers hidden; no phone without `inbox.read`; a merged lead
  marked, a lead with no contact and one whose contact has no lead not marked; `subscribed` for both
  leads of one family; `crm_lead_move` with a stale `from`, with `converted`, and with a failing
  audit insert (the status stays); one event per real change and none while off; a broadcast that
  raises keeps the `domain_events` row; a broken outbox still lets the message, the booking and the
  subscription through; EXPLAIN with 5,000 leads for the cards and the trials.
- [x] Red; write; green; commit `feat(db): add the pipeline cards and the lead status event`.

### Task 3: Shared contracts

**Files:** `packages/shared/src/messaging/chat/crm/pipeline/*` (routes, card, page and move
schemas, the move kinds and reasons as `z.enum`s); the event in
`packages/shared/src/schemas/events` and in
`apps/api/src/common/infra/domain-events/event-handlers.ts`; the builder `aPipelineCard()`; i18n
`crm.pipeline.*` in ar.json and en.json, from «Words». The label of `pipeline.move`
(`packages/shared/i18n/ar.json:7204`) names only deals: make it «نقل العملاء والصفقات بين المراحل»,
in English `Move leads and deals between stages`.

- [x] Failing tests: schemas refuse extra keys; every list answer carries `server_now`; every
  reason, move kind and error code has words in both files. Commit
  `feat(shared): add the pipeline contracts and the lead status event`.

### Task 4: API

**Files:** `api/sales/pipeline/{board,move,trial}/*`, its own module; it takes `CrmGateModule` and
`@CrmSection('pipeline')` from `@/modules/messaging/numbers` (its index gains
`export { CrmGateModule, CrmSection, CrmSectionGate } from './crm/gate';`) and the follow-up reader
from `@/modules/messaging/follow-ups`: a provider and export of `FollowUpsModule`, moved out of
`follow-ups.job.ts`, returning the whole timing or null, which replaces the job's
`FollowUpsSettings` and `NotificationPolicy` parameters. `board-move.ts` and `trial-state.ts` are
pure, with Stryker through `apps/api/stryker.pipeline.config.mjs`,
`apps/api/vitest.pipeline.config.mts` and the script `mutation:pipeline`. The inbox's cursor
`numbers/crm/inbox/list/crm-inbox-cursor.ts` moves to `apps/api/src/common/db/page/`, used by the
inbox and the pipeline; the contacts cursor stays.

**Produces:** `GET /crm/pipeline?owner=` (source, counts, first 10 cards a stage, owner choices,
`server_now`), `GET /crm/pipeline/cards?stage&owner&cursor&limit` (with `server_now`),
`POST /crm/pipeline/leads/:id/move`. Each card carries `moves` (stage, kind, reason, time, what it
opens) and `locked` with its reason.

- [x] Failing tests: Review focus 1–4; a trial_done lead with a family → مشترك, and a contacted lead
  after a missed trial → حجز حلقة تجريبية, both open the chat for both roles; a second lead of a
  subscribed family; a teacher's number; a trial given a new time is still refused, a cancelled one
  allowed; attended then cancelled; a trial in progress; a trial ahead → حضر is `trial_not_yet`.
- [x] Failing tests: 404 while off; 403 per key and role; with ownership enforced the admin moves
  any lead, sales move hers and not another's or an unowned one; contacted → no_reply asks for
  confirmation; the follow-up facts with automation off, rule off, paused, done and overdue; the
  job's tests and today's `PATCH` tests unchanged and green.
- [x] Stryker on the two pure files; `contracts.snap.json`; commit
  `feat(api/pipeline): add the sales board and its guarded moves`.

### Task 5: Client core

**Files:** `packages/client-core/src/messaging/templates/crm/pipeline/*` (keys, `queryOptions`, the
move call, `crm-pipeline-live.ts` called inside `refreshCrmInbox`); the batch throttle of
`crm-contacts-refresh.ts`, renamed, not copied; every pipeline key stale on `CRM_LIVE_JOINED`; the
live map (a payload schema per kind); the `list` target of both apps
(`web/features/messaging/inbox/api/live/live.ts:61-63`,
`phone/inbox/thread/live/use-inbox-realtime/use-inbox-realtime.ts:32-35`).

- [x] Failing tests: keys; each kind; a malformed or unknown payload refreshes nothing; an inbound
  message moves its card to the top of the stage without a reload; a viewer without the inbox
  channel refreshes on focus. Commit `feat(client-core): add the pipeline reads`.

### Task 6: Web

**Files:** `web/features/sales/pipeline/*`: `PipelinePage`, `StageBoard`, `StageColumn`, `LeadCard`,
`StageList`, `MoveDialog`, `OwnerFilter`; routes `routes/admin/pipeline/index.tsx` and
`routes/sales/pipeline/index.tsx` (folders: `routes/sales` is at its cap, and Task 10 adds a page
beside the first); the nav, `ADMIN_PAGES`, and `firstAllowedPage` and `firstSalesRoute`, which skip
a section that is off. Saving «أقسام التواصل» refreshes the public settings.

- No family: the admin tree opens `/admin/book?leadId&phone&name` (a subscription adds `pkg=8`), the
  sales tree `SalesRegisterDialog` for a trial (its `thread` prop narrowed to the fields it reads)
  and the chat for a subscription. Choose by the tree first, then by the key: a custom role based on
  sales cannot open /admin. A family: `/admin/inbox?phone=` or `/sales/inbox?phone=`.
- The wizard has no link back to the board; the browser's back button returns to the same tab, stage
  and owner from the URL.
- [x] Failing tests, screens: off (no pipeline request, and no landing page per role), loading,
  error with retry, empty stage, empty «عملائي» with «عرض الكل»; each URL default and an unknown
  stage; no board and no tabs under 768 px; the list's paging; a stage heading still in view at the
  10th card.
- [x] Failing tests, moving: keyboard move end to end; a closed stage is text with its reason; the
  confirm inside the same dialog; drop on each kind; focus and toast after a move, also for a card
  that lands past the 10th place; 409 `stage_changed`, 409 `needs_confirm`, 404 and offline; no
  `pipeline.move`; a locked card; the links per tree and family; back from the wizard.
- Kits first, test first with their showcase: an optional `mark?: { tone, glyph }` on web-kit
  `TabOption` (drawn with `NuqtaGlyph`, hidden from screen readers), the kit `Toast` action at
  `min-h-11 sm:min-h-9`. Off: `<FormAlert>{t.common.notFound}</FormAlert>`;
  `pipelineNavCan` beside `contactsNavCan` in `SectionShells.tsx`; the pipeline rows last in
  `ADMIN_PAGES`; `isContacts` in `first-sales-route.ts` widened to `/sales/pipeline`.
- [x] Failing tests, access: the spoken names of the owner, the button and the columns; 44 px
  targets at 390 px; RTL, LTR and dark. Commit
  `feat(staff-web): add the sales pipeline board and list`.

### Task 7: Phone

**Files:** `phone/inbox/leads/pipeline/*` (`PipelineList`, `MoveSheet`, `OwnerSheet`; the stage
chips are the kit's `FilterPills`, as in `phone/inbox/leads/list/LeadsList/LeadsList.tsx:29-32`);
`InboxScreen`: the view «مسار المبيعات» in both trees, its views turned into a lookup table;
`route-permissions.ts` (`tabOpen`) and `phone/sales/app/lib/sales-tabs.ts`. One gate hook,
`usePipelineAccess()` exported from `@/inbox`, shaped as `use-contacts-access.ts`; its `read` is a
third argument (default false) of `tabOpen` and `salesTabItems`; `notification-route.ts` keeps two
arguments. The kit `FilterPills` gains an opt-in prop that keeps the picked pill in view.

- No family: `inTree(useTreeBase(), …)` over `/inbox/book`, so the sales tree gets
  `/sales/inbox/book`; always with `leadId`, `phone` and `name`, since a card's lead is not in the
  cached list. The mode is per role (`phone/booking/screens/BookTrialScreen.tsx:33-40`): sales
  `register`; the admin none for a trial and `subscribe` for a subscription. Sales subscribe in the
  chat. A family: the chat, `/inbox/thread/{phone}`, through `inTree` too.
- [x] Failing tests: the view and the tab for the four combinations of `pipeline.read` and
  `inbox.read` in both trees; chips with counts; the owner sheet, and the same counts as the web for
  the same viewer; the sheet's answers of every kind; params per role, family and tree; loading,
  error, empty, empty «عملائي» and the saved list; 409, 404 and offline; the notice read out and
  focus after a move; no `pipeline.move`; a locked card; 44 px targets. Commit
  `feat(staff-mobile): add the sales pipeline`.

## Part B: custom pipelines (start only when Part A is green, as defined above)

### Task 8: DB and setting (built)

**Files:** `mig/20261230000130_pipeline_tables.sql` (`pipelines`, `pipeline_stages`, `deals`: RLS on,
no policy, `revoke all` from `anon` and `authenticated`; the stage belongs to the deal's pipeline
by a composite key; `contact_id` `on delete set null`; no length check on names),
`…140_deal_cards.sql` (`crm_pipeline_viewer`, `crm_deal_cards`, `crm_deals_of_conversation`,
`crm_deal_contacts`; names through Part A's `crm_pipeline_name`, so a name of seven or more digits
is no name without `inbox.read`), `…150_deal_writes.sql` (`crm_deal_event`, `crm_deal_seen`,
`crm_deal_create`, `crm_deal_move`, `crm_deal_update`), `…160_pipeline_manage.sql`
(`crm_pipelines_list`, `crm_pipelines_usable`, save, shift and archive of pipelines and stages, all
under the advisory lock `(851, 0)`), `…170_contact_deals.sql` (`crm_contacts_merge` and
`crm_contact_absorb` replaced from their newest bodies, every earlier line kept: deals move to the
receiving contact, and a merge's snapshot lists them under `deals`). The setting
`crm_pipeline_source` in `packages/settings/src/domains/crm` (owned by `crm_sections`, public,
in `OWNED_VALUE_GROUPS.crm`, not in `CRM_SETTING_KEYS`). SQL reads no setting here: the archive
functions take `p_custom` from the API.

- Text tests `api/sales/pipeline/tests/{deal-migrations,contact-deals}.migration.test.ts`; SQL specs
  `e2e/tests/sales/crm-deals-{access,writes,contacts,race,absorb-race}.sql.spec.ts` and
  `crm-pipelines-manage.sql.spec.ts` (a deal created during a merge and during an absorb, with two
  real sessions).
- Codes beyond the brief: `pipeline_not_empty` (a pipeline with open deals is not archived),
  `stage_missing` (a stage gone or of another pipeline) and `name_taken` (a second live pipeline,
  or a second live stage of one pipeline, with the same name). `deal.stage_changed` has `to` null
  when a deal is archived. A deal write locks the pipeline before the stage, as an archive does; a
  rename keeps the old name in its audit row, and every change of order is audited.

### Task 9: API (built)

**Produces** (`api/sales/pipeline/{common,deals,pipelines}`, behind `@CrmSection('pipeline')`):
`GET /crm/pipeline/custom?pipeline&owner` (the deal board; none or an unknown pipeline = the first
usable one), `GET /crm/pipeline/custom/cards`, `GET /crm/pipeline/deals?conversation=` (the
contact panel), `GET /crm/pipeline/contacts?q=` (the dialog), `POST /crm/pipeline/deals`,
`PATCH /crm/pipeline/deals/:id` (title or archive), `POST /crm/pipeline/deals/:id/move`;
`GET|POST /crm/pipelines`, `PATCH /crm/pipelines/:id`, `POST /crm/pipelines/:id/stages`,
`PATCH /crm/pipelines/stages/:id` (one change: name, shift up or down, or archive);
`PUT /admin/crm/pipeline/source` (audited, 409 `pipeline_missing`). Deal routes answer 409
`source_changed` on lead statuses, Part A's three lead routes on custom; 403 `contacts_required`
without `contacts.read` (a route's `permissions` list is any-of, so the service checks it).
The source write and an archive are separate transactions: a source switched to custom in the
same instant as the last usable pipeline is archived is not prevented by a lock (the pages
refresh on `source_changed` and `pipeline_missing`).

### Task 10: Web (built)

The same board, list, column, move dialog and page serve both sources: `PipelinePage` reads
`crm_pipeline_source` and renders the lead body or `DealPipeline`. New: `DealCard`, `DealDialog`
(contact search, title, stage), `PipelinePicker` («المسار ▾» in the control row), `StagesPage`
at `/admin/pipeline/stages` (`pipeline.manage`, its own `ADMIN_PAGES` row), `SourceCell` in the
pipeline row of «أقسام التواصل», and `DealsBlock` in `CrmContactPanel`. Browser spec
`e2e/tests/sales/crm-deals.spec.ts` (create and move a deal, 1280 and 390 px, Arabic and English,
a 60-character title and name, pictures in `e2e/screenshots/crm-pipeline/`).

### Task 11: Phone (built)

`PipelineView` shows Part A's `PipelineList` on lead statuses or `DealList` on custom pipelines;
`InboxScreen` reads `view`, `pipeline`, `stage` and `owner` from the route (zod, unknown = the
default) and writes picks with `useNavigation().setParams`. The pipeline choice sits in the owner
sheet (the row button reads «المسار: {name}»), «صفقة جديدة» in the header's trailing slot;
`DealSheet` creates a deal; the source choice is a radiogroup in the pipeline row of the sections
screen (only while the section is on); `DealsBlock` is a sibling of `ContactPanel` in the person
sheet and opens the board with `router.dismissTo` after the sheet closes. No stages page.

### Task 12: Ship

- [ ] E2e: `e2e/tests/sales/crm-pipeline.spec.ts` (a move, a refusal, an action that books, a drag from
  «جديد» to «عميل مفقود / اعتذر» in RTL and in LTR, the switch off); `e2e/areas.json` (pages,
  module, SQL specs).
- [ ] `scroll-areas.spec.ts` is at its cap: move `SIZES`, `allowedAt`, `expectOneScroller` and
  `inEnglish` to `e2e/support/platform/` and write `scroll-areas-pipeline.spec.ts` (desktop only).
  It seeds 12 leads in one stage and one in the last, turns `crm_pipeline_enabled` on before the
  page and off in `afterEach`, waits for the board, then measures `/admin/pipeline` as the admin
  and `/sales/pipeline` as a sales user from `makeAssistant` (signed in with `signInSales`), in
  Arabic and English.
- [ ] Design review (heuristic-evaluation, design-qa-checklist, critique-brand-consistency); the
  guards with `guard:scroll`, knip, jscpd, `native-changes.mjs`. One draft PR into develop; CI green
  as defined above; do not merge.

## Left out, and choices the owner may change

- **Left out:** money, won or lost and its reasons, assigning from a card, the channel filter
  (until phase 4), search on the board, undo, bulk moves, manual order, choosing a colour for a
  custom stage, creating a lead by hand, stage management and dragging on the phone, and on lead
  statuses the chat's link «فتح في مسار المبيعات»: the admin's chat already shows and changes the
  status, and without search the link could not land on the card.
- **May change:** a trial ahead refuses instead of warning; a lost lead goes back to تم التواصل
  before a subscription; a lead with a family books and subscribes from the chat; a lead whose
  family has a package is refused four stages; sales see every lead; the goal on the card; 10 cards
  a column; the phone view inside «المحادثات» instead of its own tab (both tab bars are full); the
  admin's phone keeps «العملاء» beside it; today's status names; no automatic move to حضر الحلقة
  التجريبية; no money on deals; deals need `contacts.read`; Part B now, while the old CRM holds no
  deals.
- **Found on the way, separate small fixes:**
  - A package converts only the family's oldest lead, and gives up silently when that lead moves at
    the same moment (`lead-conversion.ts:22-29,39-44`). The other lead stays in its stage and can
    still get trial offers. The board refuses the wrong moves but does not repair it.

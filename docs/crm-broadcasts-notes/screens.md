# Map: screens for phase 6 (Broadcasts, «البث»)

Read at develop `0412b9fdff`. Nothing was run or changed. Lines marked **P** are proposals, not code facts.
Phase 5 code is cited from `origin/feat/crm-pipeline-checked` at `b36d7f681e` and marked **(p5)**: it may change.

Short paths used below:

| Short | Path |
|---|---|
| WK | `packages/web-kit/src/components/ui` |
| MK | `packages/mobile-kit/src/ui` |
| SW | `apps/staff-web/src` |
| SM | `apps/staff-mobile/src` |
| WC | `apps/staff-web/src/features/messaging/contacts` |
| MC | `apps/staff-mobile/src/inbox/leads/crm/contacts` |
| AR | `packages/shared/i18n/ar.json` |

## 0. What the approved board draws

`docs/design/crm/Broadcast.dc.html` draws **one state only: step 2 of 4, on a computer** (:30-35).

- Back link and title (:27-28). Four step pills; a done step carries its count (:31-34).
- One line: WhatsApp only, approved template only (:38). Line select (:42). Template cards (:45-47).
- One variable: a contact field, plus a fallback text (:50-56).
- Side: preview bubble with its button (:60-64), then «reaches / left out: unsubscribed / left out: sent in the last 7 days» (:65-69).
- Footer: back and «next: schedule» (:72-75).

Not drawn anywhere: the list of broadcasts, steps 1, 3 and 4, the report, the stopped state, every phone screen.
Other boards: the gold «إرسال بث» link ends the contacts bulk bar (`docs/design/crm/Contacts.dc.html:63`); «البث» sits after the pipeline in the menu (`docs/design/crm/Nav.dc.html:36`).

## 1. Kit components: what exists, what is missing

A path under WK or MK is in the kit. A path under SW, SM, WC or MC belongs to one app only.

| Need | Web | Phone |
|---|---|---|
| Stepped page | No kit piece. Two feature copies: `WC/import/ImportPage/ImportSteps/ImportSteps.tsx:5-23` and `SW/features/teaching/booking/WizardSteps.tsx:5-26` (on a phone it shows only the current step's name) | No kit piece. Wizards print «step n of total» as the header subtitle: `SM/booking/makeup/MakeupWizard.tsx:43-52` |
| Fixed footer (back, next) | `WK/layout/sticky-bar/StickyBar/StickyBar.tsx:4-19` | No fixed footer found. `MK/layout/ButtonRow/ButtonRow.tsx:7-24` puts two buttons in a row; forms scroll in `MC/parts/KeyboardScreen/KeyboardScreen.tsx:5-21` |
| Filter sheet | `SW/components/table-toolbar/TableToolbar.tsx:40-85` opens `FilterPanel.tsx:15-55` (its button names the result count) | `MC/ContactsScreen/FilterSheet/FilterSheet.tsx:8-36`, built from kit `Sheet` and `MC/parts/PillGroups/PillGroups.tsx:6-24` |
| Table or list | `SW/components/data-table/DataTable.tsx:33-143`; `fill` = the one scroll box, `stacked` = cards on a phone (:42-44, :105) | `MK/lists/LazyList/LazyList.tsx:6-20` (FlashList) |
| Paging | `WK/layout/Pager/Pager.tsx:10-76` needs a total. Keyset lists use `WC/list/ContactsPage/ContactsPager/ContactsPager.tsx:4-22` | `usePagedQuery` (`packages/mobile-kit/src/lib/query/paged-query/paged-query.ts:11`) passed to `LazyList` as `paged` |
| Virtual rows | **None.** No react-virtual or TanStack Virtual in staff-web or web-kit. There is `WK/layout/lazy-row.ts:1-5` (`content-visibility`) | Yes, FlashList inside `LazyList` |
| Template preview | `SW/features/messaging/templates/preview/TemplatePreview.tsx:10-31` (props `body`, `block`), not exported by `SW/features/messaging/templates/index.ts:1-20` | `SM/inbox/composer/TemplatePreview.tsx:10-42` (props `template`, `params`) |
| Bubble frame | `TemplateFrame`, `TemplateButtons` exported by `SW/features/messaging/inbox/index.ts:84-85` | `SM/inbox/messages/template/TemplateFrame.tsx` |
| Variable = field, else fallback | **Missing.** Nearest: `SW/features/messaging/inbox/composer/components/TemplateParamFields.tsx:37-110`, tied to one chat | **Missing.** Nearest: `SM/inbox/composer/TemplateForm.tsx:41`, tied to one chat |
| Progress bar | **Missing** (no `progressbar`, `<progress>` or `<meter>` on web) | **Missing.** `MK/form/player/ProgressBar` is the audio seek bar and is not exported (`MK/form/player/index.ts:1-3`) |
| Stacked bar | `WK/charts/StackedBar/StackedBar.tsx:6-28`; a segment can filter a table (`StackedBar.types.ts:14-15`) | **No chart at all**, on purpose: `SM/finance/summary/SummaryScreen.tsx:12`, `SM/ops/dashboard/DashboardScreen/DashboardScreen.tsx:17` |
| Other charts | `BarList.tsx:6-31`, `ChartFigure.tsx:7-41` (chart or table switch), `ColumnChart` in `WK/charts` | None |
| Date and time | No kit piece. Pattern: `SW/features/teaching/meetings/scheduled/ScheduleFields.tsx:16-46` (`input type=date` + 15-minute select + zone note) | App level, two patterns: `SM/meetings/create/ScheduleFields.tsx:22-70` (takes a zone; day chips, hour and 15-minute steppers, zone note), and `SM/core/ui/form/date-picker/index.ts:1-3` (native dialogs, any minute) |
| Confirm | `WK/feedback/InlineConfirm/InlineConfirm.tsx:6-33`, `WK/overlay/ConfirmSwitchDialog/ConfirmSwitchDialog.tsx:7-43`, `Dialog` with `compact` or `layout: 'sheet'` (`WK/overlay/Dialog/Dialog.types.ts:22-33`) | `MK/feedback/InlineConfirm`, `MK/feedback/Sheet` |
| Empty | `WK/display/EmptyState/EmptyState.tsx:4-28`, or `emptyText` of `DataTable` | `MK/feedback/EmptyState` |
| Loading, error | `WK/display/query-state/QueryState.tsx:19-38`: skeleton, error with retry; keeps old rows when a re-read fails | `MK/feedback/SkeletonCard`, `ErrorState`, `ErrorLine`. `LazyList` with `paged` draws the error with retry when it has no rows (`LazyList.tsx:16-18`), but no skeleton |
| Status chip | `WK/display/StatusChip` | `MK/feedback/StatusChip` |
| Menu «more» | `WK/overlay/more-menu`, `RowMenu`, `WK/layout/HeadActions/HeadActions.tsx:5-21` | `MK/feedback/MenuSheet` |

### 1a. Pieces to build

1. A step bar. **P** Move booking's `WizardSteps` shape into web-kit with labels as props, and let both wizards use it. A third copy risks the duplicate check (jscpd). On the phone keep the header subtitle, no new piece.
2. A template preview both the composer and the wizard can use. On web export the existing one; `TemplateParamFields.tsx:37-110` already draws it a second time.
3. A variable row: contact field + fallback. New on both apps; its rules belong in a package.
4. A schedule field in the academy's zone (see 1b).
5. A share bar on the phone, if the report keeps a chart there. **P** One small kit bar with a spoken label. On web reuse `StackedBar` with a «waiting» segment, so progress and result are the same picture.
6. A contact picker for one test recipient. None found by the names `ContactPicker` or `PickContact` in either app.

A new kit piece needs a test first and a `Name.showcase.tsx` (CLAUDE.md rule 17).

### 1b. The academy's zone

- The real value is the setting `academy_timezone` (`packages/settings/src/domains/academy.ts:13-17`). It has **no `public: true`**, unlike its neighbours (:10, :24), so an app cannot read it from the public config.
- `ACADEMY_TZ` is a constant and «only the last fallback of a display» (`packages/time/src/format/viewer-zone.ts:8-9`).
- The api reads the setting where a day is the academy's: `apps/api/src/modules/finance/payments/payments.controller.ts:28`.
- Both meeting forms take a `tz` prop, but it is the viewer's zone (`SM/meetings/create/ScheduleFields.tsx:18-19`). The native phone pickers give a bare wall time (`SM/core/ui/form/date-picker/picker-values.ts:1-24`).
- **P** Reuse the two meeting patterns: they agree on 15-minute times on web and phone. Drop their length field and pass the academy's zone. The phone one offers only 14 days ahead (:22).
- So the server must return the zone with the draft, or take date + time and do the conversion. The helper is `wallInstant(date, hhmm, zone)` (`packages/time/src/zone/zoned.ts:45`).
- «Not in the past» uses server time (`useServerNow`), and the server checks it again.

## 2. Contacts page and its bulk bar

### Web
- Page order: head, view tabs, filters, bulk bar, table, pager (`WC/list/ContactsPage/ContactsPage.tsx:14-47`).
- Filters, saved view and walked cursors live in the URL (`WC/api/contacts-search.schemas.ts:13-24`). **Picked rows are local state** (`WC/list/ContactsPage/use-list-state.ts:12`): they survive a filter or page change and are lost on leaving.
- At most 100 picks (`packages/shared/src/messaging/chat/crm/contacts/contracts/contact-bulk.schemas.ts:4`). «Select all» takes only the rows on screen (`WC/list/ContactsPage/picks.ts:6-23`). A page is 25 rows (`contact-row.schemas.ts:71`).
- A searched or filtered list has no known total (`WC/list/ContactsPage/contacts-page.helpers.ts:30-34`).
- The bar says the broadcast waits for phase 6 (`WC/list/ContactsPage/BulkBar/bulk-action.schemas.ts:3-10`, `BulkBar.tsx:8` beside it). Which button shows comes from tables keyed by action and permission (`BulkBar/bulk-bar.helpers.ts:22-43`).
- After an action the bar lists the skipped people with a reason each (`bulk-bar.helpers.ts:81-96`, `BulkBar/BulkResult/BulkResult.tsx:4-30`). The same idea fits «who was left out».

### Phone
- One list, a toolbar and the bar (`MC/ContactsScreen/ContactsScreen.tsx:12-52`). Selecting starts from the ⋯ menu (`ContactsMenu/use-contacts-menu.ts:12-51`). Same cap of 100 (`selection/selection.ts:7-25`), also local state (`selection/use-selection.ts:5-23`).
- Every action is a `BulkKind` that opens a picker sheet, through `Record<BulkKind, …>` tables (`MC/ContactsScreen/BulkBar/use-bulk-bar.ts:63-103`, `use-bulk-choices.ts:71-91`). «No broadcast here» (`BulkBar/bulk-actions.ts:13`).

### Starting a broadcast from there (**P**)
1. A separate button beside the actions, on both apps. It is not a bulk action: it opens a page, it does not run on the picks.
2. Press: the server creates a **draft** from the picked contact ids and returns its id. The app opens the wizard at that id, on the audience step.
3. The import wizard already works this way: its id is in the URL, so leaving and coming back works (`WC/import/ImportPage/use-import-page.ts:12-16`, `SW/routes/admin/contacts/import.tsx:4-19`; phone `MC/ImportScreen/ImportScreen.types.ts:3-6`).
4. The step is worked out from the saved record plus the step the person chose (`import-page.helpers.ts:61-75`, `MC/ImportScreen/import-steps.ts:35-63`). A broadcast draft has one status for three steps, so «which parts are filled» must decide, not the status alone.
5. Show the button only when the section is on, the person holds `broadcast.send`, and the page is the admin one. The admin-only pattern is `headActions` (`contacts-page.helpers.ts:125-131`), because contacts also has a sales page (`SW/routes/sales/contacts/index.tsx`).
6. Opening the wizard from the broadcasts list starts with an empty draft and the same audience step.

### Why the contacts filter is not the audience step
- Its fields are: view, search, tag, channel, stage, owner, one custom field (`contact-row.schemas.ts:74-83`).
- The real campaign's groups were about package state, a held trial, and «our message is the last one and older than 2 days» (facts.md). None of these can be said with that shape. There are also no tags yet.
- The rules for who is left out are not in it either.
- So the audience step needs its own rules and its own **count read** on the server: how many get it, how many are left out, and why. A contacts filter can be one of its sources.
- 100 picks cover only the two small groups, not the two large ones.

## 3. Routes, menus, loading a section

### Web: files a new section touches
| What | Where |
|---|---|
| Route file, one page per URL | like `SW/routes/admin/contacts/index.tsx:1-20`; `routeTree.gen.ts` is generated and committed |
| Lazy loading | Automatic: `autoCodeSplitting: true` (`packages/config/vite.js:30`). No hand-written `lazy()` |
| Menu item | `SW/components/shell/nav/admin-nav-items.ts:6-19`; groups filtered by key at `:109-113` |
| Hide while off | a wrapper like `contactsNavCan(can, useContactsOn())` (`SectionShells/SectionShells.tsx:34`, `WC/api/nav-can.ts:3-19`). Phase 5 nests a second wrapper (p5) |
| The switch | `crmSectionOn(usePublicConfig(), 'contacts')` (`WC/api/use-contacts-on.ts:4-5`; `packages/settings/src/domains/crm/crm-sections.ts:51-52`). The switch is public (`packages/settings/src/domains/crm/crm.ts:9-14,20`) |
| Key per path | `ADMIN_PAGES` in `SW/features/people/auth/admin-access.ts:6-40`. CRM pages stay **last**: they answer «not found» while off, so they must not be a landing page (:34-35) |
| Page title in the phone bar | taken from the menu item with the longest matching path (`SW/components/shell/nav/nav-title.ts:7-23`), so `/admin/broadcasts/<id>` reads «البث» by itself |
| Off page | `WC/ContactsOff/ContactsOff.tsx:3-6` |
| Shell tests | mock the feature's index: `SectionShells/tests/loading.test.tsx:24-26`, `SectionShells.test.tsx:20-22` |
| Scroll test | add the path to `ADMIN_PAGES` and the switch in `e2e/tests/platform/scroll-areas.spec.ts:22-54,75,107,119`. It sets only the contacts switch today |

- Icons: there is no megaphone in `WK/display/icon.tsx`. Either add one there or use `send`.
- Client calls and keys sit in `packages/client-core/src/messaging/templates/crm/` (`contacts/`, `inbox/`; p5 adds `pipeline/`). A `broadcasts/` folder is the sibling: keys, query options, mutations, live map.
- Live refresh: contacts maps each event to stale keys and joins bursts (`crm/contacts/crm-contacts-live.ts`, `crm-contacts-refresh.ts`). Import progress is refreshed by an event, not by polling (`WC/import/ImportPage/RunStep/RunStep.tsx:8-42`).

### Phone
- A route file is one line that exports a screen from `@/inbox`. Contacts has the same files twice: `apps/staff-mobile/app/(tabs)/more/contacts/` and `app/sales/more/contacts/`.
- No lazy loading per section: `SM/inbox/index.ts:1-31` is one barrel with every screen.
- Links are built per tree (`MC/contact-links.ts:5-19`).
- Contacts is a row in «More» (`SM/more/screens/MoreScreen/MoreScreen.tsx:35`), shown by switch and key (`SM/more/sections/ContactsMoreRow/contacts-row-shown.ts:4-9`). The pipeline is a view inside the chats tab (p5).
- Each CRM screen checks access itself: `MC/use-contacts-access.ts:7-17`; off shows `MC/parts/OffScreen/OffScreen.tsx:5-13`.
- **P** «البث» is a second «More» row under contacts, admin tree only.

## 4. Words already in the i18n files

There is **no `crm.broadcasts` group**. `crm` holds only `inbox` and `contacts` on develop. Already there:

| Words | Where |
|---|---|
| Key name «إرسال البث» | AR:7343, `en.json:7343` |
| Section name «البث», its description, and «حد يومي: 500 رسالة» | AR:11525-11529, `en.json:11519-11522` |
| Message states: queued, sent, delivered, read, failed | `enums.messageStatus` AR:5149 |
| Template states and kinds | `enums.templateStatus` AR:5157, `enums.templateCategory` AR:5166 |
| Names of the two approved templates | AR:4329-4330 |
| Why a send failed, by Meta's code: too many messages to this person (131049), stopped marketing (131050), not on WhatsApp (131026), wrong variable count (132000) | `messages.errors` AR:4699-4716 |
| The provider's balance is empty | `messages.errors.wa_payment_hold` AR:4721 |
| Stale, expired, auto messages off, template not approved | AR:4728-4735 |
| «خطوة {n} من {total}», next, back | `booking.stepOf` AR:1056 and below |
| Skipped person «{name}: {reason}», counted picks | AR:11822, 11825, 12121 |

- Read failure words through `sendErrorReason(code, t.messages.errors)` (`packages/client-core/src/core/errors/send-error.ts:8-11`). Both apps already do.
- `wa_payment_hold` promises that the message goes out by itself after a top-up. A stopped broadcast waits for «resume», so it needs its own sentence.
- «500» is only text. No setting for a daily cap was found in the settings package.
- «البث المباشر» (AR:6966) means live video, not this section.
- To write, in Arabic and English: title, list columns, broadcast states, four steps, audience rules, reasons for being left out, fallback, test message, schedule note with the zone, confirm sentence with the count, stop, resume, retry, report, empty states, and the bulk button.

## 5. One title row and one control row, at 1280 and 390 px

### The rule in the repo
`docs/66-staff-portal-round-2.md:9-15`: one list per view, one vertical scroll area, a second list goes to a tab or its own page, a wide table on a phone uses `stacked`. A chart or a short line is not a list.

### Pieces on develop
- `PageHead` is a wrapping row that sticks (`WK/layout/Page/Page.tsx:25-28`). `HeadActions` keeps the first button and moves the rest under «⋯» below 640 px (`HeadActions.tsx:5-21`).
- `TableToolbar` is the one control row: search, a filter button with its count, and a slot at the end (`TableToolbar.tsx:40-85`).
- `PageFrame` owns the only page scroll (`SW/components/shell/layout/PageFrame.tsx:10-14,31`). A `fill` table takes over the scroll only on tall windows (`SW/components/data-table/TableBox.tsx:11-14`).
- Below 900 px the app bar already prints the page name (`SW/components/shell/header/MenuBar.tsx:20-42`).

### The best example (p5)
- `SW/features/sales/pipeline/PipelinePage/PipelineHead/PipelineHead.tsx:11-26`: title, tabs, one filter and a help menu in **one** row. Below 768 px the title is spoken only, and the controls move into the chip row.
- `SM/inbox/leads/pipeline/PipelineList/PipelineList.tsx:11-51`: a small header, one row of chips, one list. The rest opens in sheets.
- The proof is a layout test at 1280x900 and 390x844, in Arabic and English, with long names: `e2e/tests/sales/crm-pipeline-layout.spec.ts:14-17,28-34`. It fails on cut text and on buttons under 44 px (`e2e/support/sales/crm-pipeline/layout.ts:8-45`). Copy it for each broadcast screen.

### Not an example
The contacts page has a title row, a tabs row, a filters row and a bulk row (`ContactsPage.tsx:14-47`). Its phone toolbar has three rows (`MC/ContactsScreen/ContactsToolbar/ContactsToolbar.tsx:7-29`). Its table is at least 48rem wide and scrolls sideways on a phone (`ContactsTable.tsx:6-50`).

### How the broadcast screens can fit (**P**)
| Screen | Row 1 | Row 2 | Body |
|---|---|---|---|
| List | title + «new broadcast» | state filter | one `DataTable`, `stacked` on a phone |
| Wizard | back + name | step bar | one step; `StickyBar` with back and next |
| Report | back + name + «⋯» (stop, resume, retry) | share bar that filters | the recipients, 25 a page |

- The step bar **is** the control row. On a phone it shrinks to «step n of 4: name».
- The board's side box becomes one short line («يصل إلى … · مستبعدون …») that opens the reasons. At 390 px the preview goes under the fields.
- A phase 6 page needs one address for both lives of a broadcast: a draft shows the wizard, a started one shows the report.

## 6. Traps

1. The board's template cards are samples. One of them is `renewal_due` (:47), whose held rows must never be touched. Another calls `welcome_greeting` «خدمي» (:46), but it is marketing. The list must come from approved templates on the chosen line.
2. Two tests say the opposite of this phase: `WC/list/ContactsPage/tests/keys.test.tsx:33,43` and `MC/ContactsScreen/tests/bulk.test.tsx:47,51`. Rewrite them as a changed behaviour. Keep «no word» for off and for a missing key. Never delete them.
3. Adding the broadcast to `BULK_ACTIONS` or `BulkKind` forces a picker and a result view on it.
4. Sending ids in the URL or in router state. Picks are local and lost on reload; make a draft first.
5. Thinking 100 picks are enough for a campaign, or raising that cap. It belongs to every bulk action.
6. Reusing the contacts filter as the whole audience step (section 2).
7. Reading `ACADEMY_TZ`, or the viewer's zone, as the academy's zone (1b).
8. Names that mislead: `PhonePreview` in web-kit previews a phone number. `ProgressBar` in mobile-kit is an audio bar. `StepStage` (`MK/motion/StepStage/StepStage.tsx:5-11`) only animates. `channel` bubbles in web-kit are the in-app chat.
9. An empty variable is refused by Meta (132000), so every variable needs a fallback. The composer requires all of them, button parts too (`SW/features/messaging/inbox/composer/lib/template-params.ts:28-81`).
10. Templates that need a lesson cannot be broadcast (`needsLesson` in `@ab/shared`). Feedback and rating templates are already kept out of pickers (`composer/lib/allowed-templates.ts:9-21`).
11. The templates list needs `messages.read` (`packages/shared/src/messaging/templates/catalog/templates.routes.ts:44`). A custom role with only `broadcast.send` would see none.
12. Building a phone chart library. The phone has none on purpose, and the update is JavaScript only.
13. `StackedBar` needs a `glyph` for each segment (`StackedBar.types.ts:8-9`); colour alone is not enough.
14. A list inside a list: the report shows recipients only. Reasons and filters go in a sheet, not a second table (`docs/66-staff-portal-round-2.md:9`).
15. A scroll box inside the wizard, the preview or the dialog breaks `scroll-areas.spec.ts` and the static guard.
16. `LazyList` shows nothing while the first page loads. Draw the skeleton yourself.
17. Polling for progress. Use an event, as the import does.
18. Forgetting the sales tree: contacts lives there too, and the button must not appear in it without a page to open.
19. People known only on Instagram or Facebook have no WhatsApp number. Count them as left out, with that reason (board :38).
20. Words in only one language, or dialect. Both files and Modern Standard Arabic are required.

## 7. Open: the code cannot decide

1. Where «البث» sits on the phone: a row in «More» like contacts, or a view in the chats tab like the pipeline.
2. How much of the wizard the phone gets: all four steps, or fewer choices in the audience step.
3. The look of the screens nobody has drawn: list, audience, schedule, review, stopped state, report, and all phone screens.
4. Is the daily cap of 500 a fixed number, or a setting the owner can change?
5. If a custom sales role is given `broadcast.send`, does it get its own page, or is the section admin only?
6. Does the phone report need a drawn bar, or is one line of text enough there?

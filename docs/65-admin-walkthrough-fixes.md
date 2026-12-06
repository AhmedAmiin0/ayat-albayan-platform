# 65 · Admin and teacher walkthrough fixes

Source: a manual walkthrough of the live staff web app on 2026-11-26 (admin role, then a teacher), English, dark theme, 1408×885. Everything under «Seen» was seen in the browser; none of it was checked against the code. Arabic and RTL, the light theme, phone widths, modals and the family roles were not reviewed.

This doc is the work list. Names, student codes, phone numbers and money figures from the walkthrough are left out on purpose: the repository is public. No PR, commit or comment adds them back.

## Rules for every PR

1. Find the code by route and by the visible text quoted here. Confirm the cause in code before changing anything. An item that turns out to be intended behaviour is not changed: its row in «Status» says why.
2. A UI item (U-lane) is fixed directly. Every layout fix is checked in both directions (Arabic RTL, English LTR) and both themes, and its PR body says how.
3. A data item (D-lane): fix the logic or the query that makes the wrong number, test first. Never edit, merge or delete records. Where the records themselves look wrong, the PR adds no data change: it puts a read-only query in its body under «Rows to report» and the item waits for the owner.
4. One commit per item id inside a PR, so each can be reviewed alone. The PR body lists «item → commit → test».
5. A fix that needs a shared schema, a controller or a client-core endpoint file while a docs/62 contracts PR is open is left out and listed under «Needs the contracts lane».
6. Each PR updates its rows in «Status» at the end of this doc.

## Order

The contracts and schemas lane (docs/62) and the component folders lane (docs/63) go first (owner, 2026-11-26). This list is worked by one builder behind them: one open PR at a time, and it opens or pushes to a PR only while no PR of those two lanes has a check queued or running.

The order is U1, U2, then D1 to D10 (numbers and rules before polish), then U3 to U11.

### U-lane: screens (staff-web)

| # | Branch | Title | Items |
|---|---|---|---|
| U1 | `fix/ux-contained-layout` | `fix(staff-web): fit the sidebar footer, the chat composer and cut-off labels` | UX-4, UX-5, UX-6 |
| U2 | `fix/ux-payment-actions` | `fix(staff-web): put payment row actions in one menu with a delete confirmation` | UX-7 |
| U3 | `fix/ux-one-scroll` | `fix(staff-web): scroll each page once and keep table headers in view` | UX-3, T-UX-3 |
| U4 | `fix/ux-dashboard` | `fix(staff-web): show each dashboard fact once and one lesson action` | UX-8 |
| U5 | `fix/ux-page-chrome` | `fix(staff-web): page titles, breadcrumbs, nav names, steady badges and the splash language` | UX-2, UX-9, T-UX-4 |
| U6 | `fix/ux-leads-messages` | `fix(staff-web): steady lead rows, tags in the page language and readable template text` | UX-10, UX-11 |
| U7 | `fix/ux-people-pages` | `fix(staff-web): one name rule, labelled row actions and a calmer student header` | UX-12, UX-13 |
| U8 | `fix/ux-schedule-finance` | `fix(staff-web): label the schedule load bar and write finance figures one way` | UX-14, UX-15, T-UX-5 |
| U9 | `fix/ux-teacher-pages` | `fix(staff-web): name the time zone and tidy the teacher pages` | T-UX-1, T-UX-2, T-UX-6, T-UX-7, T-UX-8, T-UX-9 |
| U10 | `fix/ux-type-scale` | `fix(staff-web): one type scale and full-size targets on the dashboard` | UX-16 |
| U11 | `docs/admin-load-findings` | `docs(repo): what makes the admin pages slow to load` | UX-1 (findings only; fixes wait for the owner) |

### D-lane: numbers and rules (api first, then the screens that show them)

| # | Branch | Title | Items |
|---|---|---|---|
| D1 | `fix/finance-margin-rounding` | `fix(api): round the finance margin once, at the end` | DATA-10 |
| D2 | `fix/dashboard-counts` | `fix(repo): make the dashboard counts match the lists they open` | DATA-4 |
| D3 | `fix/lesson-final-status` | `fix(api): give every past lesson a final status` | DATA-3, T-DATA-4 |
| D4 | `fix/lesson-balance` | `fix(api): never show more lessons left than the package holds` | DATA-2 |
| D5 | `fix/report-rules` | `fix(repo): one time, one count and one rule for lesson reports` | T-DATA-1, T-DATA-2, T-DATA-5, T-DATA-6, T-DATA-9 |
| D6 | `fix/finance-teacher-cost` | `fix(repo): name the teacher cost in finance for what it is` | DATA-1 |
| D7 | `fix/student-status-tabs` | `fix(repo): make the student tabs add up to the total` | DATA-7, T-DATA-3 |
| D8 | `fix/schedule-sets` | `fix(repo): count the same lessons on the admin and teacher schedules` | T-DATA-7, T-DATA-8 |
| D9 | `fix/test-records-out` | `fix(api): keep test records out of dashboard and finance totals` | DATA-6 |
| D10 | `fix/name-and-date-fallbacks` | `fix(repo): a fallback for empty guardian names and the real application date` | DATA-8, DATA-9 |

Report only, no PR: DATA-5 and DATA-11 (the queries ran read-only on 2026-11-27 and the rows went to the owner; see «What the read-only reports showed»). DATA-12 is fixed in its own PR (`fix/users-role-record`).

## Owner decisions, with the default each PR takes until he says otherwise

| Item | Question | Default |
|---|---|---|
| DATA-1 | Is the finance margin accrual (what teachers earned) or cash (what was paid out)? | Accrual stays in the margin. The line is renamed to say «earned», the amount paid shows beside it, and both pages use the same month rule. |
| DATA-3 | Which final status does a past lesson get that nobody confirmed or recorded and no family reminder reached, and do lessons that ended before the outcome cutoff change? | No change: unreminded `scheduled` lessons stay «Needs confirmation» for staff, nothing that ended before `lesson_outcomes_since()` changes, and staff close each one with the existing outcome correction. |
| DATA-2 | What does a full refund do to the subscription's status? | No automatic status change (refund effects are chosen per case). The fix is the lesson balance and showing «refunded» beside the paid state. |
| DATA-5 | Should saving a second open package with the same terms for one student ask first? | Decided by the owner on 2026-11-29 after seeing duplicates: the API answers 409 `duplicate_open_package` (with the open package's id) to a second unpaid package of the same size, lesson length and start; every subscribe form keeps one `clientRequestId` while it is open. A renewal starts on the day after the current package's last lesson (400 `renewal_overlaps_current` before it) and carries no lessons used before (400 `used_before_on_renewal`). Rows saved before stay; a duplicate is closed in the app with «cancel duplicate». |
| DATA-6 | Which records are tests? | Only records already carrying the test flag are left out of totals. The PR reports rows that look like tests; flagging them is the owner's action in the app. |
| DATA-11 | May lessons be used before a package is paid? | No rule changes. The rows are reported. |
| T-DATA-5 | Does an absent lesson need a report? | Follow the rule the code and docs already state; if they disagree, report it and change nothing. |
| T-DATA-8 | Which lessons does a schedule's count include? | Live lessons only (not cancelled, not moved away), on both views, with the count labelled. |
| UX-12 | Which name shows for a teacher? | The name in the page language, with the other one as the fallback, everywhere. |

## U-lane items

### U1

**UX-4 Sidebar footer overflow.** Seen: the theme switch (Auto, Light, Dark) and the time-format switch (Auto, 12-hour, 24-hour) each sit in a horizontally scrolling box narrower than its content, so a scrollbar shows and «24-hour» is cut. The fixed footer covers the Finance links until the nav is scrolled, and on deep pages the nav scrolls on its own so the logo leaves the view. Done when: both switches fit without scrolling and every nav item is reachable without the footer covering it (for example by moving the switches into the account menu).

**UX-5 Message composer is crushed.** Seen on `/admin/inbox?phone=…`: with the list, the thread and the subscription panel side by side, the message box is about 140 px wide and its placeholder wraps to five lines; the thread column is about 350 px. Done when: the composer spans the thread column, the thread has a sensible minimum width, and the right panel narrows or folds first.

**UX-6 Cut-off primary content.** Seen: schedule cards cut student names and statuses («Absent with…», «Needs confi…») and the last day column is clipped at the edge; a lead status badge reads «Trial lesson boo…»; the students table's «Note» column is cut at the edge; the messages search box shows «Search b». Done when: these read in full at 1408 px wide, or carry a tooltip or an expand where space is truly short.

### U2

**UX-7 Destructive actions on Payments.** Seen: every row shows a red «Delete» button beside «Edit»; bank-transfer rows also stack «View attachments», «Edit amount» and «Edit», so row heights differ. Done when: row actions live in one menu, delete asks for confirmation, and «Edit» and «Edit amount» are merged or clearly told apart.

### U3

**UX-3 Nested scroll containers.** Seen on `/admin`: the sidebar scrolls, the main card scrolls, and «Today's lessons» is a fixed-height scrolling list inside it; list pages add a fourth scroller around the table. Done when: each page has one vertical scroll for its content, table headers stay in view, and inner lists do not trap the wheel.

**T-UX-3 Inner scroll card (teacher pages).** Seen: every teacher page puts its content in a fixed-height card with its own scrollbar while the page does not scroll; on the report form the submit buttons are below the fold inside that card. Same fix as UX-3.

### U4

**UX-8 Dashboard.** Seen: «Needs confirmation» and «Packages needing payment or renewal» appear twice (cards and the work panel); the fourth card is taller because its label wraps; each lesson shows a disabled «Join the lesson» above an active «Open the room now» (show the one that applies); the latest messages list shows a raw template name («You: Template: …»).

### U5

**UX-2 Splash screen ignores the page language.** Seen: with the page in English, the splash is in Arabic and its ellipsis lands on the wrong side. Done when: the splash follows the stored language and direction.

**UX-9 Navigation and page chrome.** Seen: the nav calls the admin feedback page «Your opinion matters» («Feedback» is clearer); nav and breadcrumb say «New leads» while the page heading says «All conversations»; Messages and Online classrooms share one icon; the browser tab title is the same on every page; six pages have no breadcrumb (classrooms, finance, invoices, feedback, short links, receivables); the sidebar count badges and the bell badge vanish while a page loads and come back; the bell shows «9+» while its label announces thousands unread (add «mark all read» or cap sensibly).

**T-UX-4 Teacher header.** Seen: the theme switch takes permanent room in the header (move it into the account menu); the bell shows «9+» for a count in the twenties; the tab title is the same on every page.

### U6

**UX-10 Leads.** Seen: «WhatsApp direct» and the relative time change position from row to row; the status filter list has no counts; the default order is not by recency and there is no visible sort control.

**UX-11 Messages.** Seen: tag chips are Arabic in the English page and sit in a horizontally scrolling strip; the empty state leaves most of the screen unused; template messages show raw placeholders such as `*{{1}}*`.

### U7

**UX-12 Students and Teachers.** Seen: teacher names are Arabic in tables but English on the dashboard and the schedule (see «Owner decisions»); row icon buttons on Students have no visible label or tooltip; «Max students» is blank for most teachers (show «No limit»).

**UX-13 Student profile.** Seen: eight header buttons of equal weight; «Course and package» and «Lesson balance» repeat the same facts; «Cancel subscription» sits beside routine actions.

### U8

**UX-14 Schedule.** Seen: the bar with a number under each teacher has no label; «your time» should name the time zone.

**UX-15 Finance pages.** Seen: one total shows decimals and the next does not; the finance summary lists several all-zero months before the first real one; the receivables column «Days overdue» reads «31 days ago»; feedback scores read «3.3  5 of 5» (use «3.3 / 5»).

**T-UX-5 Teacher schedule.** Seen: a «Teacher» column shows only the teacher's own name and takes room the day columns need; names and statuses are cut; moved and cancelled entries weigh the same as live lessons, and the lesson count includes them (the count rule is T-DATA-8).

### U9

**T-UX-1 Lesson times have no time zone label.** Seen: the header shows two clocks with the academy's zone first; the «Next lesson» card gives a time in the teacher's zone, which beside the other clock looks as if the lesson has passed; the schedule says only «your time». Done when: the teacher's own zone leads the header, and a lesson time names its zone wherever a second zone is on screen. The time itself comes from the server and is formatted with the shared formatters (rule 22).

**T-UX-2 Today page.** Seen: the same confirmation appears twice (an alert with «Open lesson» and the «Next lesson» card with «I will attend»); notification alerts are Arabic in the English page and use 24-hour time and Arabic dates while the rest is 12-hour English; alerts list one «Write the report» item while the student's file shows several reports waiting; «1 lesson ended today» is plain text with no way to see which lesson.

**T-UX-6 Available times.** Seen: the page title and the section title are the same words; all seven days are the same with no «copy to all days»; the × and + buttons have no labels or tooltips; the save button is below the fold; the timeline starts at 08:00 (check what happens to availability before it).

**T-UX-7 Students list.** Seen: tabs are ordered Subscribed, Trial, All with All selected (the admin list puts All first); «Last lesson: None» and «Attendance 0%» after one absence read harshly (use «—» and hide the percentage until there are a few lessons).

**T-UX-8 Lesson report form.** Seen: the form uses about two thirds of its card; no nav tab is active and there is no way back to the student or to Today; attendance is not prefilled although the lesson is already marked absent elsewhere.

**T-UX-9 Student file.** Seen: each «Reports not written yet» row repeats the student's name on the student's own page; two lesson tables («Lessons in the next 14 days» and the month picker) could be one list.

### U10

**UX-16 Consistency and accessibility.** Seen on the dashboard: ten font sizes (12, 13, 15, 16, 18, 19, 24, 26, 28, 32 px) and 38 links or buttons smaller than 28 px in one dimension. Done when: sizes come from the type tokens and targets meet the kit's minimum (rule 17). Shared fixes follow the lanes of docs/61 §8 where they overlap.

### U11

**UX-1 Slow page loads.** Seen: after navigation most pages show a skeleton for 5 to 9 s; the schedule was still a skeleton at 9 s; a hard load first shows a full-screen splash. Do: profile the data fetching of the schedule, teachers, payments and finance pages (waterfalls, unbounded reads, a query per row) from the code and the e2e traces. This PR is the findings and a proposed fix per bottleneck; larger changes wait for the owner. Target: list pages show data in under about 2 s on a normal connection.

## D-lane items

**DATA-1 Finance «Teacher payouts» shows earnings, not payouts.** Seen: the finance page's «Teacher payouts» for the year equals the total still owed on the payouts page converted at the page's rate, while the payouts page shows nothing paid; for the current month the payouts page says «No lessons counted this month» although finance shows an amount for it. Make label and number agree on both pages (see «Owner decisions»), and find why the month differs.

**DATA-2 Lesson balance exceeds the package size.** Seen: the messages side panel of one subscription shows more lessons left than its package holds; the same subscription shows «Active» and «Unpaid» after its payments were refunded in full. Check the lessons-left sum and how a full refund shows.

**DATA-3 Past lessons stuck in pre-lesson statuses.** Seen: the dashboard's «Pending reports» lists lessons a month old still marked «Needs confirmation» or «Confirmed». A past lesson should reach a final status: look for a missing job, a job that is switched off, or a missing transition. If the cause is a setting on the live system and not code, report it and change nothing.

**DATA-4 Dashboard counts disagree with their destinations.** Seen: «Needs confirmation» links to a schedule view that shows a smaller count for the current week (either the scopes differ or one count is wrong: make the link land on the same set); «Lessons today» lists only the lessons still to come while the schedule shows earlier ones today too (rename to «Remaining today» or count all).

**DATA-5 Possible duplicate packages in receivables (report only).** Seen: one student has several identical unpaid rows created the same day, and another has two near-equal rows on one day. Report the rows and how they were created; delete nothing.

**DATA-6 Test records in production totals.** Seen: students, a teacher and internal meetings that are plainly tests count in receivables and dashboards. See «Owner decisions».

**DATA-7 Student tab counts.** Seen: All is three more than Subscribed plus Trial. Find the statuses of the rest and whether a tab is missing.

**DATA-8 Job applications.** Seen: every row shows the same «Applied on» date and the status «New»; several have «—» as the name. It looks like an import time standing in for the real date. Fix the logic that shows or stores it; report the rows.

**DATA-9 Guardian names.** Seen: guardian names that are «-», emoji only, or a handle copied from a chat profile. Add validation where a name is entered and a fallback where it is shown; report the rows.

**DATA-10 Gross margin rounding.** Seen: the headline margin is one unit away from revenue minus the two cost lines, and from the sum of its monthly rows. Round once, at the end.

**DATA-11 Unpaid subscription using lessons (report only).** Seen: a subscription with nothing paid has lessons used. Confirm the rule in docs/03 and report the rows.

**T-DATA-1 One lesson, two times.** Seen: the schedule, the students list and the student file show a lesson in the teacher's zone; the lesson report header shows it an hour later, in the academy's zone. The report page is not formatting in the viewer's zone.

**T-DATA-2 Lesson numbering disagrees.** Seen: for one lesson the report header says «Lesson 3 of 8» and the student file says «Lessons: 4 of 8». Check which statuses each counter includes and use one counter.

**T-DATA-3 Teacher students tab counts.** Seen: All is one more than Subscribed plus Trial. Same cause as DATA-7.

**T-DATA-4 Past lessons with no outcome.** Seen: lessons one and three weeks old still read «Not recorded». Related to DATA-3.

**T-DATA-5 Reports requested for absent lessons.** Seen: «reports waiting» counts lessons whose status is absent. See «Owner decisions».

**T-DATA-6 Opening the report form creates a draft.** Seen: a lesson read «No report yet»; after the form was opened and nothing typed it reads «Draft». Create the draft on first input, not on page load.

**T-DATA-7 Lessons booked outside availability.** Seen: a teacher available from mid-morning to late evening has entries just after midnight and at 3 AM, both moved later to the same hour in the afternoon: an AM/PM slip at booking. Validate a booking time against the teacher's availability, or warn before saving.

**T-DATA-8 Admin and teacher schedules show different sets.** Seen: for one teacher and week the teacher view lists more lessons (cancelled and moved ones included) than the admin schedule. See «Owner decisions».

**T-DATA-9 Attendance may count cancellations as absences (unconfirmed).** Seen: students whose last lesson is cancelled show «Absent 1 · 0%». Verify that the absence is a real earlier lesson; fix the counter if it is not.

## What the read-only reports showed (2026-11-27)

The reports ran read-only on the live data. The rows went to the owner; this section keeps only what a fix needs, with no record named. Each line narrows where its PR should look.

| Item | What the data shows | What it means for the fix |
|---|---|---|
| DATA-2 | No single package has more lessons left than it holds. The student in question has several open copies of one package (DATA-5). | Look at the panel's sum over a student's open packages, not at the balance of one package. |
| DATA-3, T-DATA-4 | Only a few past lessons (about 2 in 100) are still «scheduled» or «confirmed». All come from weekly rules, none has attendance, and none had its room opened. | The step that closes past lessons runs. Find the case it leaves out: a lesson nobody opened or recorded. |
| DATA-5 | Every duplicate is its own «create» by one sales account, seconds to minutes after the first, each with its own request id; several have a pay link. Some were closed later with the existing «cancel duplicate» action. | Nothing is retried by the system: the form lets the same package be saved again. A question before a second open package with the same terms would stop it (see «Owner decisions»). |
| DATA-7, T-DATA-3 | The students outside «Subscribed» and «Trial» are exactly those whose status is `expired`. | A missing tab, not a wrong count. |
| DATA-8 | Every applicant row was written by the sheet import in one batch and never changed since. About half have an empty name. The import keeps the sheet row it came from, but no application date. | «Applied on» shows the import time. The real date has to come from the sheet (a column the import fills), or the label must say «Imported on» until then. |
| DATA-9 | About a dozen guardian names are punctuation, an emoji, one character, a phone number or a chat handle. All come from the direct WhatsApp source, where the name is the chat profile's. | The fallback at display covers them; validation belongs where a person types a name, and the chat source needs a default when the profile name has no letters. |
| DATA-6 | The test flag is set on one student and one login. A demo teacher and a meeting titled as a test carry none: teachers and meetings have no test flag. | With the default (only flagged records leave the totals) those two stay in. A flag for teachers and meetings is a migration, so it waits for the owner. |
| DATA-11 | A few unpaid packages have lessons used. One is a duplicate copy that carries the used lessons while the paid copy carries none; one is a zero-price package shown as «unpaid»; one has more lessons used than it holds. | Used lessons go to the first open package, paid or not. Check that rule against docs/03, and show a zero-price package as something other than «unpaid». |

## Status

Each PR sets its rows: `fixed (#n)`, `not a bug: <why>`, `waits for the owner: <what>`, or `needs the contracts lane`.

| Item | Status |
|---|---|
| UX-1 | open |
| UX-2 | fixed (U5, `fix/ux-page-chrome`): the splash in `apps/staff-web/index.html` was fixed Arabic RTL. An inline script after it now reads the saved language (`ab.locale`, `LOCALE_STORAGE_KEY`) and, for English, sets `lang="en"`, `dir="ltr"` and the English line, so the ellipsis ends the line on the right side; nothing saved or an unknown value stays Arabic |
| UX-3 | fixed (U3, `fix/ux-one-scroll`), with docs/66: the frame, the fill tables and the dashboard were made single scrollers by docs/66 PRs 3 and 7 (#1361, #1495: TableBox `tall:` fill with the header pinned inside it, today's lessons flow in their tab), so this PR does the rest: the instant lesson student search (`MeetingStudentPicker`) and the meeting invitee search (`InviteeSearch`) scrolled inside their dialog body; both now show six results and flow in the body, as `StudentPicker` and `LinkPicker` do. The scroll guard is docs/66 PR 11 |
| UX-4 | fixed (#1076): the nav scrolls in its own box above a plain foot; the theme and time-format switches moved to the account page |
| UX-5 | fixed (#1076): the side panel sits beside the chat only when the thread is 48rem wide, else it folds under it |
| UX-6 | fixed (#1076): schedule chips wrap names and statuses, the week grid fits 1408px, the lead status column fits the longest chip, the students note wraps, the inbox search has its own row |
| UX-7 | fixed (U2, `fix/ux-payment-actions`): each payment row has one labelled actions menu (kit `RowMenu`), delete last and still confirmed; «Edit» is now «Edit date, method and note» and the amount changes only through «Edit amount», which asks first; the other money tables follow in docs/66 UX-R2-41 with the same `RowMenu` |
| UX-8 | fixed (U4, `fix/ux-dashboard`), with docs/66 UX-R2-5 (#1495, which split /admin into tabs and dropped the latest messages list, so its raw template line is gone): the «Today» tab repeated the work strip's «Needs confirmation» and «Packages needing payment or renewal» tiles (`TodayKpis`); they now show once, in the «Work» tab's strip, and «Today» keeps its two facts, «Remaining today» and «Open now», whose tiles fill their row so a wrapped label never makes one taller. Each lesson showed a disabled «Join the lesson» above «Open the room now» (`StaffJoinButton`); it now shows the one that applies: before the window «Open the room now» with the opening time, then the join. The same control serves the classrooms page and the teacher cards, so they change too. Default taken: the work counts move to the work tab, no badge on the tab (the kit badge means unread) |
| UX-9 | fixed in part (U5, `fix/ux-page-chrome`): Online classrooms uses the `monitor` icon, Messages keeps `chat` (the other shared icons are docs/66 UX-R2-8); every admin nav page gets a breadcrumb under its nav name (`crumbsFor` reads the nav list, so classrooms, finance, invoices, feedback, short links and receivables have one); the tab title is «page · academy» (`useTabTitle` in `AppShell`, the sales unread count first as before). Waits for #1515 (docs/66 PR 9 changes `NotificationBell` and both i18n files): the names («Feedback» as the teacher nav says, one «Leads» name for nav, trail and heading) and the bell cap («99+», the button keeps the exact count; «Mark all read» is already in the panel) follow in this PR once it merges. Not reproduced: the badges vanishing on navigation. The shell stays mounted across admin pages and nothing resets or removes the count or bell queries, so they are absent only on a full page load until their first answer; a recording of the steps is needed to go further |
| T-UX-4 | fixed in part (U5, `fix/ux-page-chrome`): the tab title as in UX-9; the bell cap waits for #1515 as in UX-9. Waits for the owner: the theme switch. docs/66 UX-R2-15, decided later and built, keeps one compact `ThemeToggle` beside the bell (`HeadPrefs`) and removed the clock switch, so moving it into the account menu would undo that decision |
| UX-10 | in progress (U6, `fix/ux-leads-messages`): the source and the age shared one wrapping line with the name (`LeadListItem`), so they moved with each name; they now have their own line under it. The default order is the latest inbound message (`LeadsRepo`), but each row showed when the lead was added, so the list looked unsorted; the row now shows the time its order reads, named («Their last message» or «Arrived», `leadRowTime`). The order sat inside the filter dialog; it is now a labelled select in the toolbar row (`LeadSortSelect`) and no chip. Each status tab now shows its count and «All» their sum (`LeadStatusTabs`), read in one grouped query under the toolbar's source, assignee and search filters (`GET /leads/status-counts`, `lead_status_counts`, migration 20261206000100, read only); each tab's spoken name says the count apart from the label |
| UX-11 | in progress (U6, `fix/ux-leads-messages`): the Arabic chips are the two automatic chat lists, created by migration 20261025000710 with the Arabic names «مشترك» and «معلم» as data (`auto_rule` `subscribed`, `teachers`). A list still under its seeded name now reads in the page language (`listLabel`: «Subscribed», «Teachers»; tashkeel and spacing ignored), in the chip row, the chat header, the lists dialog and the edit and delete dialogs; a typed or renamed list stays as typed. The chip row (`ChatListChips`) wraps instead of scrolling sideways, so no list hides past the edge (with docs/66 UX-R2-54, which keeps this row). With no chat open, «Choose a conversation» (`InboxPage`) sat as a small box at the top of the thread column; it now fills the column, centred. The raw `*{{1}}*` is the composer's template preview (`TemplateParamFields`): it printed the stored text, so an empty variable read as `{{n}}`; each empty variable now shows its field name in brackets (`previewParams`), and what is sent is unchanged. Next: the web never draws WhatsApp markers (`*bold*` shows its asterisks in the preview and the chat bubbles, `LinkedBody`); the shared parser exists (`parseWaMarkup`, drawn on the phone by `WaText`), so a web-kit renderer on it follows in this PR once #1529 (component folders lane, which changes the web-kit index) merges |
| UX-12 … UX-16, T-UX-1, T-UX-2, T-UX-5 … T-UX-9 | open |
| T-UX-3 | fixed (U3, `fix/ux-one-scroll`): the teacher pages already scroll once (the frame, `PageFrame`, is the one scroller, docs/66 section 1); what remained was the report form's send and save at the end of a long form. Both report footers (`V2Footer`, `ReportEntryFooter`) now pin them with the hint in the new kit `StickyBar` («إرسال التقرير وحفظه»), one bar per student so a lesson with several students keeps each one's own; the settings, integrations and availability save bars, built by hand the same way, use it too |
| DATA-5, DATA-11 | open |
| DATA-8 | fixed in part, the rows wait for the owner (D10, `fix/name-and-date-fallbacks`): the applicant import (`mapJobApplicants` in `tools/migrate`) wrote no date, so `created_at` was the import time and «Applied on» showed it on every row. The import now dates each applicant by the earliest day of its conversation rows («التاريخ», Riyadh midnight in UTC, like sheet-only leads); rows from the reply tab, which has no date, keep the import time. Rows already imported change only when the owner runs the import again (it updates them by phone). «New» is intended: the sheet keeps no hiring status, so every imported applicant starts at the first step. An empty name already shows «—». The PR's «Rows to report» counts the rows that share the import time |
| DATA-9 | fixed, the rows wait for the owner (D10, `fix/name-and-date-fallbacks`): one rule, `readableName` in `@ab/core` (at least two letters and no «@»). A typed guardian name must pass it (`personName` in `guardianCreateSchema`, so the create, edit and booking forms refuse «-», an emoji, one letter, a phone or a handle); a new chat lead keeps no profile name that fails it (`LeadsService.upsertByPhone`), so the lead shows its number; and the student file, the students lists, receivables and the phone family row show «Guardian» («ولي الأمر», the existing `students.family.noGuardianName`) for a stored name that fails it. Stored names are not changed; the PR's «Rows to report» counts them |
| DATA-6 | fixed in part, the rest waits for the owner (D9, `fix/test-records-out`): nothing read the test flag (`students.is_test`, migration 20261117140100) outside the classroom checks, so a flagged student counted like a customer. A flagged student now stays out of the dashboard's «Subscribed» count, its unpaid packages count and the teacher load (`DashboardRepo`), out of receivables (`ReceivablesRepo.packages`) and out of the finance card's revenue and teacher cost (`finance_card_totals`, migration 20261203000200, no row changes; a real student's share of a shared lesson is unchanged, and cash paid to teachers stays). Default taken: only flagged records leave the totals. Teachers and meetings have no test flag, so the demo teacher and the test meeting stay in until the owner wants a flag for them (a migration) |
| T-DATA-8 | fixed (D8, `fix/schedule-sets`): the two weeks read the same lessons but counted different sets. The admin count (`ScheduleCounts`) counted the lessons on screen, which hide moved, cancelled and excused ones by default (docs/10 §5.1) and include them once «Show cancelled» is on; the teacher week (`MyWeek`) counted every lesson the API returned, cancelled and moved ones too. Both now count with one rule, `liveCountText` in the schedule feature: only lessons that will or did take place (not `rescheduled`, `cancelled_*` or `excused`), whatever is shown, labelled «n lessons, not counting cancelled or moved» («n حلقة دون الملغاة والمنقولة»). Default taken: live lessons only, on both views, with the count labelled. How moved and cancelled entries look on the teacher grid is T-UX-5 (U8) |
| T-DATA-7 | waits for the owner (D8, `fix/schedule-sets`): intended by the rule that every teacher is bookable all day. With `teachers_always_available` on (the default, migration 20261012000320), booking, reschedules, the instant lesson and rule generation check against `bookableSlots`, which is 00:00–24:00 every day, while the hours page and the follow-up proposals read the saved grid (`listSlots`). So a time outside the saved hours, such as an AM/PM slip, saves with no warning; with the setting off, every write path refuses or warns on an `outside_availability` clash. Warning against the saved grid while the setting is on changes that rule, so it needs the owner's go. No code change; the PR's «Rows to report» counts live lessons outside their teacher's saved hours |
| DATA-7 | fixed (D7, `fix/student-status-tabs`): a missing tab, not a wrong count. The kinds (`student-lists`) named only active and the three not-subscribed statuses, so package-ended students (`pending_renewal`, `expired`) were counted only under «All». Every status now sits in one kind: «Pending renewal» (`pending_renewal`, `expired`) and «Stopped» (`paused`, `churned`) join «Subscribed» and «Trial» on the admin students page, the sales teacher drawer and the phone teacher file, so the segments add up to «All». The two new tabs take the student status names already in the translations (`enums.studentStatus`: «Pending renewal», «Stopped») and an empty one says «No students» |
| T-DATA-3 | fixed (D7, `fix/student-status-tabs`): the same cause as DATA-7. The teacher board lists current students only, so it gains «Pending renewal» and no «Stopped» segment |
| DATA-1 | fixed (D6, `fix/finance-teacher-cost`): the finance line was what teachers earned for payable lessons (`finance_card_totals`, `v_teacher_payable_lessons`: accrual), named «Teacher payouts». It is now «Teachers earned» («ما استحقه المعلمون») on the finance page, its month table and the source table, stays in the margin, and «Paid to teachers» shows beneath it (new `paid` rows of `finance_card_totals`, `teacher_paid` in the summary). The months differed for two reasons: the card booked a lesson in its Riyadh month while `/admin/payouts` counts it in the teacher's month (`monthWindow`), and the payouts page lists only payouts someone calculated, so a month nobody calculated said «No lessons counted this month». The card now reads each lesson on its teacher's clock (migration 20261203000100, no row changes), and the payouts page's empty state says the month is not calculated yet and how to calculate it. Default taken: accrual stays in the margin |
| T-DATA-6 | waits for the owner (D5, `fix/report-rules`): the stated contract creates the drafts on open. docs/11 §4 R1 (`GET /lessons/:id/report-form`, `ReportsService.form` → `ensureDrafts`) makes one draft per student when the form opens, and every form entry carries that draft's id for autosave and submit. Creating it on first input changes the R1 contract and both report forms (web and phone), so it needs the owner's go and its own PR. Nothing changed |
| T-DATA-1 | fixed (D5, `fix/report-rules`): the report form header (`V2Header` on the web and the phone) formatted the start in the student's zone; the rest of the page uses the viewer's (an admin's own, the teacher's for a teacher). The header now takes the page's zone |
| T-DATA-2 | fixed (D5, `fix/report-rules`): the form's «lesson n of total» took n from `v_lesson_sequence` (completed lessons only, across every package) and the total from the newest package; the student file and the PDF count the lesson's place in its package (`v_package_lessons` with `packageSlot`). The form now uses that place (`ReportNumberRepo`, `lessonNumbersOf`); a student with no package keeps the completed-lesson sequence (R-LES-03) |
| T-DATA-5 | not a bug (D5, `fix/report-rules`): code and docs agree that an absent lesson owes a report. docs/11 §4 R11 counts every started lesson whose status is open or an outcome (`REPORTABLE_STATUSES` includes `no_show` and `excused`), docs/13 relaxes the required fields when the student was absent, and the form has an absent card for it. Default taken: follow the stated rule, no change |
| T-DATA-9 | not a bug (D5, `fix/report-rules`): `teacherAttendanceKind` checks a cancelled status before the student's attendance, so a cancelled lesson is always «cancelled» and never in the rate; «Absent 1 · 0%» comes from an earlier lesson in the board's 14-day window that was a no-show or marked absent. Tests now pin it |
| DATA-2 | fixed (D4, `fix/lesson-balance`): no package held more lessons than its size; the chat's subscription line (`packageLine` on the web, `packageText` on the phone) named the newest package and gave the lessons left across every live package (`subscriptionOf` in `thread-people.mapper.ts`), so two open copies of one package read as one package with twice its lessons. The thread view now carries `open_packages` and the line names «Open packages: n» instead of one package when it is above one. A full refund left the package «Active» and «Unpaid» with no word of the refund: the view now carries `refunded_amount` (refunds of the newest package in its own currency, `refundedIn` in `@ab/money`, one read per family) and the money line (`dueText` on the web, `dueLine` on the phone) names «Refunded: amount» beside what is due. Default taken: no automatic status change |
| DATA-3 | waits for the owner (D3, `fix/lesson-final-status`): not a code bug. `OutcomeSettleService.runOnce` (settings `lesson_confirmation_required` on, the default) closes `confirmed` → completed and a `scheduled` lesson whose family reminder went out → no_show; `decideLessonOutcome` leaves a `scheduled` lesson with no sent reminder as «Needs confirmation» for staff, and skips every lesson that ended before `lesson_outcomes_since()`, both by the rule of migration 20261103001000 (no retro change). The job reads only the last 14 days, so such a lesson is never revisited; `OutcomeCorrection` lets staff close an ended open lesson at any age. Choosing a final status for them is an owner decision («Owner decisions», DATA-3); the PR's «Rows to report» counts them per case |
| T-DATA-4 | waits for the owner (D3, `fix/lesson-final-status`): the same lessons as DATA-3 seen from the teacher's list: «Not recorded» is the label of an ended lesson still `scheduled` or `confirmed` with no attendance; it changes once the owner picks the final status (DATA-3) or staff correct the lesson |
| DATA-4 | fixed (D2, `fix/dashboard-counts`): «Needs confirmation» counts the `scheduled` lessons of the summary's week (it counted the next 48 h, which on a Thursday ran into next week) and both its tiles open `/admin/schedule` on that same week; «Lessons today» counted only lessons not yet held, as `/admin/classrooms` lists them, so it is renamed «Remaining today» («الحلقات المتبقية اليوم») and keeps its destination; the dashboard's two confirmation tiles are one fact, merged in U4 (UX-8) |
| DATA-10 | fixed (D1, `fix/finance-margin-rounding`): each line is rounded once (cents in the API, whole units on screen) by `footLine`/`footMonths` in `@ab/money`; every total is the sum of the month rows and every margin is revenue minus the costs as shown, on the dashboard, the finance page and the source table |
| DATA-12 | in `fix/users-role-record` |

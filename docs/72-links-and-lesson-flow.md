# 72 · Link audiences, app links and the teacher–student lesson flow

Owner asks of 2026-12-16 (after docs/71). Part 6 starts after docs/71 Part 3 (#1546) merges;
Part 7 after docs/71 Part 2 (teacher chat modes) merges, because both rewrite the same screens.
Mockup of the running lesson in chat, the reschedule request and the saved media:
https://claude.ai/artifact/3oqkmoQMmVQu4xVtVL9gAq

Migration stamps: Part 6 `20261218000100–199`, Part 7 `20261218000200–399`.

## Part 6 · Customer, staff and shared links; Android App Links

A link the platform sends belongs to exactly one audience. A customer link opens the family app
when it is installed, a staff link opens the staff app, a shared link always opens the browser.

| Audience | Host and path prefixes | Opens |
|---|---|---|
| customer | `app.ayatalbayan.com/report/`, `/feedback/`; `family.ayatalbayan.com/join/`, `/lesson/` | family app `com.ayatalbayan.family` |
| staff | `app.ayatalbayan.com/teacher-report/`; `api.ayatalbayan.com/join/` (a teacher's lesson or meeting invitation) | staff app `com.ayatalbayan.admin` |
| shared | `app.ayatalbayan.com/l/`, `/r/`, `/join/<token>` (guest and family room tokens), `/m/<token>` (meetings), `/classroom/`, `/teacher/`, `api.ayatalbayan.com/meet/` | browser only |

- The `/report/`, `/feedback/` and teacher links are inside Meta-approved template buttons, so the
  hosts stay; the apps claim those exact prefixes instead of a template change.
- `family.ayatalbayan.com/join/<43 characters>?m=<meeting>&s=<student>` is a student's meeting
  invitation (docs/81 §6): the family app opens the meeting's room, and everyone else goes on to
  `app.ayatalbayan.com/m/<token>`. Sent only while `settings.family_meeting_links_in_app` is on
  (off by default) and `WEB_ORIGIN` holds an https origin on a `family.` host; otherwise the link
  stays `/m/<token>`. An invited teacher's is below; every other invitee's is `/m/<token>`.
- `app.ayatalbayan.com/join/<token>` stays shared: the family app opens that page in a browser
  itself, so claiming it would loop. The customer lesson link is docs/71 Part 3's
  `family.ayatalbayan.com/join/<lessonId>`.
- One table, `packages/shared/src/schemas/links/link-audiences.ts` (zod enum of audiences, rows of
  host + prefix + app), is the only source. Tests pin that every link builder's output matches a
  row, that each app's `app.json` `intentFilters` (`autoVerify: true`) list exactly its rows, and
  that no prefix is claimed twice.
- `assetlinks.json`: static files in `apps/staff-web/public/.well-known/` and
  `apps/family-web/public/.well-known/` (Caddy's spa snippet serves files that exist), generated from
  the table by a script with a check that they are current; the API serves the same JSON at
  `GET /.well-known/assetlinks.json` for `api.ayatalbayan.com`. `app.` lists both apps, `family.` the
  family app, `api.` the staff app. Content-Type `application/json`, no redirect.
- Fingerprints (Play Console › App signing, 2026-12-16; public values). Family: `5E:A0:C0:14:F5:4E:CD:0A:51:53:B6:72:1A:ED:06:42:7E:9D:80:82:74:7B:85:F1:60:0E:96:63:D8:6E:65:1F`,
  `26:03:22:38:75:6B:A6:0A:7B:38:9F:E4:78:9D:4B:D7:86:45:66:62:87:8B:C9:7F:1B:48:9D:A1:A2:41:A5:E9`,
  `C9:2C:A3:B1:2F:E2:2D:FE:C2:03:82:66:93:93:DF:19:51:C1:0E:CC:D5:A4:B9:D0:0D:1C:45:36:50:E6:C2:D9`,
  upload `0E:B2:3F:5C:FF:81:BE:6B:EF:44:59:1A:8D:3C:AE:A4:F6:AC:CE:98:FD:DF:EA:AC:82:98:DB:E4:C2:62:EF:DF`.
  Staff: `3B:7F:42:27:FC:FA:98:B1:21:8E:05:1B:71:32:26:66:A2:6B:1A:B1:0F:7B:B4:47:F8:36:38:08:83:DF:11:2A`,
  `68:B7:E2:8D:68:5F:C2:2F:FA:72:C4:17:B2:C5:B1:91:71:AB:FA:7F:68:03:47:68:59:FB:AA:09:B1:57:E2:20`,
  `EF:1A:09:58:FE:D3:BE:D3:35:70:09:6D:2C:0A:E3:E7:47:E3:2F:DD:94:89:7A:92:B6:AA:60:96:C5:97:7E:2D`,
  upload `C0:33:3A:40:25:A5:12:50:23:81:AB:0A:A9:87:9A:67:62:31:A9:06:07:84:60:86:92:8B:B6:A3:E0:CA:45:76`.
- Every claimed prefix has an expo-router route that opens the matching screen; signed out, the
  app's own login runs and then returns to that screen; in the staff app it offers the link's web
  page too, for a reader who is signed in there alone. A link the app cannot show (unknown or
  expired) shows the app's invalid-link screen with «فتح في المتصفح» via an in-app browser tab.
- **A lesson in our own classroom.** The teacher's reminder, new-student alert and the entry on the
  teacher's own Google calendar name `<API>/join/<token>`, never the classroom page: that page is no
  app's, so Android opened the browser. A lesson on Google Meet keeps its plain Meet link. The
  academy's main calendar keeps the classroom page, since the token names one teacher. `<API>` is
  `API_PUBLIC_URL`; without an https address there, every text keeps the classroom page.
- **What a press of that link does.** In the app, for the signed-in teacher it names, the lesson is
  read at that moment: our classroom or the stored link, whichever holds it now; nothing once it was
  cancelled, moved to another row, given to another teacher, or ended more than two hours ago. A
  browser knows nobody, so it always goes on to `/classroom/<lesson>`, behind the sign-in, as before:
  a text forwarded to somebody else never leads to a Google Meet room. The signature lives 90 days
  past the planned end, so a lesson moved to another day keeps the texts already sent.
- **The button of the same message** has a token of its own purpose, as before: it closes two hours
  after the planned end, and in a browser too it leads to where the lesson is held.
- **Before the room opens** `GET /teacher/join-links/:token` answers the classroom page with
  `opens_at`: 15 minutes ahead, or later when `settings.join_opens_before_min` is less, as the room's
  own join holds (most reminders come an hour ahead). The app says when the room opens, asks again at
  that time while its screen is in front, and lets the teacher in; an app whose script does not read
  the field opens that page in a browser tab. A read that nobody answers (no connection, a 5xx) does
  not end the wait: the screen stays and asks again every 15 seconds, up to five times, before it
  leaves the next try to its reader. The api's refusal ends it at once.
- **A link screen acts once, and only in front.** Another screen of the app above it (an answered
  call's room, a chat, another link) uses it up: it opens nothing any more, and uncovered it is the
  reader's landing. Only a lesson not open yet goes on waiting, if no room was entered meanwhile.
  The phone's background and lock screen cover nothing: a waiting teacher is let in
  on return. A reader who leaves while the join is on its way stays where they went. The link pressed
  again, or its reader back in the app, asks again about a room that did not open. No answer (no
  connection, a 5xx) says the lesson or the meeting could not be opened and offers to try again; only
  the api's refusal calls a lesson's link old, or opens a meeting's web page.
- **While a room runs on this phone** its microphone is on, so no screen may lie over it with no way
  back. A `/join/` link that opens nothing now (a lesson's before its hour, a meeting's, an old or
  refused one, one nobody answered about, another account's) gives way to that room at once, and
  «العودة إلى الرئيسية» on every link's screen, in both apps, leads to it first and to the landing
  only when no room runs. Nobody is taken out of the room, and nothing is said as they come back:
  the room has no place for another screen's words. The early lesson is entered later as ever, by
  its link pressed again, its button or Today. A Google Meet lesson still opens its tab. A screen
  between the link and the room may ask before it is left (a shared lesson's report form): the link
  closes first, so the question stands once, on that form; «later» leads on to the room and «write
  it now» stays on the form. One rule: `goHomeFrom` and `useRoomFirst` in the staff app's
  `core/links`, `goHome` in the family app's.
- **A link that opened in a browser tab** (a Google Meet lesson, a web page) closes its own screen:
  closing the tab shows the screen it was pressed on, such as the chat it came in. Only from a cold
  start, with nothing beneath it, is it the reader's landing. The running room still comes first.
- **An invited teacher's meeting link** is `<API>/join/<key>.meeting`. For a teacher picked from the
  staff (a link and a text to copy, beside the notification) the key is the meeting's id: it opens
  nothing without a staff sign-in, so the table keeps no token for them and a forwarded link gives
  nobody a guest's seat. For one typed by the number on record it is their personal token, as in
  `/m/<token>`. In the app both open the meeting's room for any signed-in staff role, or say when it
  opens; signed out, an id asks for the app's sign-in and a token opens `/m/<token>`. A browser goes
  on to `/meeting/<id>` or `/m/<token>`, and an app whose script knows no meetings is told to open
  that page. The mark gives the key a join token's shape, which is what makes such an app ask.
- Admins, assistants and salespeople get no link of their own yet: an app without this script opens
  `/join/` for a teacher only. `MeetingLinks.staff` decides it, and may name every role once phones
  have the update. The general link copied for guests is always `/m/<token>`. A teacher's lesson
  link one of them presses (in that teacher's chat, or forwarded) opens in a browser tab at once, as
  in any browser: our classroom page lets in, by their own sign-in, an admin, a salesperson and the
  assistant of one of its students, and refuses the rest. A report link still says whose account it
  is for, as its page is the teacher's alone.
- **After a rollback.** A server from before this change does not know the `/join/` links this one
  writes, so the ones already sent are dead until the newer server is back. The button of a reminder
  or an alert still works. A meeting invitation has no button, and an entry on a teacher's own
  calendar names the dead link, so after a rollback send the teachers' invitations again and press
  «زامن الآن» once (the daily run at 05:00 Riyadh does the same): the entries are written anew with
  the classroom page.
- Android only: iOS Universal Links wait for the Apple account. `intentFilters` are native, so the
  family app ships as a new Play build and the staff app as a new build; old installs keep opening
  the browser until they update. After deploy, check both hosts with Google's Digital Asset Links
  `statements:list` before the store builds go out.

## Part 7 · Teacher and student around a lesson

Applies to both apps and both web apps. Server time decides every window (rule 22).

1. **Teacher reschedules and cancels** the teacher's own lessons, through the existing
   reschedule and cancel services with a teacher scope (`lessons/reschedule`), never another
   teacher's, never a past lesson. Family and teacher hear it through the existing schedule notices.
   A cancel by the teacher returns the lesson to the student's package and is unpaid to the teacher
   (default until the owner says otherwise; a lookup table keyed by who cancelled).
2. **Student requests a reschedule**: from the lesson screen, a proposed time (checked against the
   teacher's lessons on the server) and an optional reason; one open request per lesson. It shows
   in the teacher's chat as a card with «قبول» / «رفض»; accept runs item 1's reschedule; either
   answer posts a card back to the student. Domain events `reschedule_request.created|answered`
   (ids only, outbox).
3. **Calls only inside a scheduled lesson**: teacher↔student calls and room joins are allowed from
   15 minutes before start to the end (docs/71 Part 3's window); the API answers 403
   `outside_lesson_window` otherwise. Outside the window the call button is disabled with the next
   lesson's time. Chat stays as the admin's chat mode sets it. After the end, until the classroom
   window closes, the teacher may join again while a student (by their link, or a guardian) is
   inside, and the student side while the teacher is: a dropped connection must not lock a side
   out of a lesson the other is still holding. Nobody else, and never a room ended for everyone.
4. **Running lesson in chat**: when a lesson's room is live, the chat shows a pinned banner
   («الحلقة جارية الآن», elapsed and end time, «انضم» / «عودة إلى الحلقة»), the chat list shows the
   row's live pill and a top bar, and the thread gets system bubbles «بدأت الحلقة» and «انتهت
   الحلقة · N دقيقة». Driven by lesson started/ended events over Realtime, not polling.
5. **Lesson resources**: the teacher attaches files, links and voice notes to a lesson (before,
   during or after it). Storage bucket with RLS: the lesson's teacher writes, the lesson's student
   and guardian read, staff read. Size and type limits; a resource posts a card to the chat and
   appears on the lesson screen.
6. **Saved media like WhatsApp**: a chat info screen with tabs «الصور», «الملفات», «الروابط»,
   «الصوتيات», grouped «حسب الحلقة» or «حسب التاريخ». It is a paged read over the existing chat
   messages by kind plus item 5's resources; nothing is copied. Teachers never see a phone number,
   in names, file names or paths (docs/71 Part 2's leak test covers it).
7. **Clear screens**: the student's lesson screen orders next lesson → «ادخل الحلقة» → resources
   → last report → «طلب تغيير الموعد»; the teacher's student screen orders today's lesson → actions
   → resources → chat. Design review with heuristic-evaluation, design-qa-checklist and
   critique-brand-consistency on both apps.

8. **Teacher meetings by permission**: a teacher creates an instant meeting link or a scheduled
   meeting and invites the academy team and/or the teacher's own students. New grantable keys in
   `packages/catalog/src/permissions/catalog.data.ts` (area `classroom`): `meetings.instant`,
   `meetings.invite_staff`, `meetings.invite_students` (a teacher reaches only their own students
   through the existing StudentScope; admin and sales any student). `meetings.write` stays the
   scheduled meeting. Seed grants: teacher and sales, admin all; a migration also grants them to
   every custom role that holds `meetings.write`, so nobody loses what they have today. The teacher
   meeting buttons, routes and API check these keys; the global switches
   `teacher_internal_meetings_enabled` and `teacher_scheduled_meetings_enabled` (turned ON on prod
   12-16, owner «allow this for now») are retired once the keys gate everything. Invitations reach a
   student as a card in their chat (app or WhatsApp per the chat mode, never showing the phone) that
   opens the meeting in the family app, and staff by bell and push. A meeting the teacher created
   and invited the student to is the second allowed contact besides the lesson window (item 3); no
   direct ringing calls outside the lesson window (inside it, ring to join: docs/79). The roles screens (web and the admin phone app, docs/71 Part 2) list the
   three keys.

e2e: a teacher cancels and reschedules; a student's request accepted and declined; a call outside
the window refused; a teacher without `meetings.invite_students` cannot invite a student; the banner appears when the room starts and goes when it ends; a resource
uploaded by the teacher is visible to the student and refused to another family; the media tabs
list it.

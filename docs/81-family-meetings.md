# Meetings for families: see it, join it, open it from WhatsApp

A family invited to a meeting could not see that it was running, and its WhatsApp link always opened the
browser. This page is the plan for one pull request that fixes both, with two small bugs beside them.
Rooms and invitations themselves are in docs/12 and docs/35; which link opens which app is docs/72 Part 6.

## 1. What changes for people

1. The family's chat (phone and web) shows a bar with «انضم» while an invited meeting can be joined.
2. The guardian and the student get a phone notification when a meeting they are invited to starts.
3. The chat's join button and the «lesson started» notification follow the lesson's real way in: our
   classroom for a classroom lesson, Google Meet for a Meet lesson.
4. A meeting link in WhatsApp opens the family app on Android. Without the app, signed out, or on an
   iPhone it opens the web page, as today.
5. An admin without a teacher record can add a PDF from the room.

Nothing changes for staff meetings, link guests, lesson rooms or who may join.

## 2. The rule for every answer: installed apps keep working

- Installed apps refuse fields and values they do not know in several answers. New data comes from a new
  route. No existing answer gains a field.
- An installed app parses the bell's `kind` strictly and loses the whole page on one it does not know.
  So the new push kind (section 4) is never served in the bell list, as `NotificationsRepo` already does
  for the app update kinds.
- The new answer is a plain `z.object`, not a strict one, so it may grow later.

## 3. The running meeting

**Route.** `GET /portal/students/:id/meetings/running`, permission `self.portal`, answers
`{ running: { id, title, starts_at, planned_end_at, opens_at, closes_at } | null, next_opens_at, server_now }`.

- The server picks one: the joinable meeting that opened last, else the next one to open today, else null.
- `next_opens_at` is the next window to open among the student's meetings, or null. The client reads
  again at the earlier of it and `closes_at`, so a second meeting that opens meanwhile is not missed.
- Joinable is `canJoinMeeting` with the academy's join window (`packages/schedule/src/classroom/internal-meetings.ts`).
  The list and the join must agree at the same instant.
- Only meetings where the student is an invitee that is not cancelled, and the meeting is not ended,
  cancelled or revoked. An instant meeting older than `meeting_max_minutes` (its default when unset or 0)
  is not running.
- Another family's student: 404 `student_not_found` before any meeting is read.
- The read is bounded, with explicit columns and an index led by `student_id`.
- `InternalMeetingsRepo` is not exported by the classroom's `index.ts`; export it there, or read the
  window through `ClassroomSettings`, which already is.

**Bar.** One shared query option in `client-core`, one component per kit.

- Time is judged by `server_now` plus elapsed UI time. The bar appears by itself at `opens_at` and leaves
  at `closes_at`.
- Words are honest: before `starts_at` it says when the meeting starts; after that it says the meeting is
  open. It never claims that somebody is inside.
- Join uses what the invite card uses today: the room in the app (`family_meetings_in_app`), else the
  family web. On the web the room opens over the page and a refusal shows in words under the bar.
- A 410 on join refreshes the read. On the phone that happens when the room screen closes.
- The bar is hidden while a room is running on this phone, including the chat sheet over a live lesson
  (`apps/family-mobile/app/room-chat/[id].tsx`).
- The update cover must not hide a running meeting: `packages/mobile-kit/src/root/in-room.ts` knows
  `/room/` and `/room-chat/` but not `/meeting/`.

**Leaving by itself.** Nothing tells a chat that a meeting ended, was cancelled or moved. A trigger on
`meetings` (after update of `ends_at`, `cancelled_at`, `revoked`, `starts_at`, `planned_end_at`, only when
a value differs) enqueues one new domain event, `meeting.changed { meeting_id }`, with a fresh id. The
existing invite listener re-saves the invited students' cards with the meeting's current start. The chat
already listens to its messages, so that write refreshes the read, and a moved meeting's card shows its
new time. Extend `realtimeCardOf` to accept an UPDATE for `meeting_invite` only.
On the phone the bar also shows over a closed chat, which hears no event. On both kits, while the thread's
socket is not joined and the screen is shown, the read is repeated each minute, and each join reads once more.

**Known limits, to say in the pull request.** Two siblings under one guardian are one invitation, stored
on the first child. A family invited by a typed phone number has no student, so no card, bar or push. A
closed chat shows no bar on the web.

## 4. The notification

A new push kind of the family, `meeting_live`, built as `lesson_live` and `family_app_update` were:

- **Kind.** Its own enum migration; a family kind in the catalogue enums; permissions `FAMILY`; in
  `LESSON_PUSH_KINDS`, so a child login hears it too; `HOME_ROUTES` for the web path; its text in both
  languages: the meeting has started, tap to join, with the meeting's title in the bell text only if the
  lock screen rules allow it.
- **Switch.** One entry in `FAMILY_ENTRIES`, on by default. That entry is the academy's own switch for it,
  on today's notification rules screen, separate from the staff's `meeting_invite`. No new setting.
- **Bell.** Its row is only the duplicate check. Add the kind to the ones `NotificationsRepo` never serves,
  list and unread count alike. The phone and browser notices go out as usual.
- **When.** The first staff member who enters a meeting's room, from the LiveKit webhook. The role is
  `roleOfIdentity` of the event's identity: `admin`, `teacher`, `assistant` or `sales` count, `guest`,
  a family role and an unknown identity do not. `RoomPresenceService` has its four parameters already
  and hands a meeting's arrival to `InternalMeetingsService.closeIfEnded`; put the two steps, close if
  ended and else tell the family, behind one collaborator so the constructor does not grow.
- **Late invitation.** A family invited to an instant meeting, or to a scheduled one that can be joined and
  whose start has passed, is told from `meeting_invite.created`. The next staff arrival also tells
  whoever was not told yet, since each login has its own duplicate check.
- **To whom.** The guardian's login and the student's own, through `familyTargets`, from invitees of kind
  `student` that are not cancelled.
- **Once.** The subject is `<meeting>:<starts_at or instant>`, so a second arrival, a rejoin or a repeated
  webhook sends nothing, and a moved meeting tells them again.
- **Never** for a meeting that ended, was cancelled or was revoked.
- **Tap.** `{ meetingId, studentId }`: a new `meeting` target in `client-core` `alerts.ts` opens the meeting
  on the phone; the web opens the portal. An app that is not updated just opens. With the app open the notice
  shows too, since the bell never lists it, but not while a room is running.
- The webhook still answers when anything here fails.

If a part of this section cannot be done as written, stop that part, leave it out and say why in the
report. Do not replace it with another design.

## 5. The lesson's real way in

- The chat's join goes back to a running room first, before any read. Then it reads the lesson fresh and
  uses `useJoin`, as the lesson card does, with busy and error text under the bar. A lesson that is not in
  the list, or has no link yet, opens the child's page. Nothing opens once the chat was left on the way.
- `openLive` (a bell row, a push tap) opens our room only when rooms are in the app and the lesson's way
  in is `classroom`. The read gets a few seconds and no retry; after that it opens the child's page.
  A cached lessons answer decides at once.
- The ring and the lesson call are not offered for a lesson whose way in is not our room. The rule lives
  once on the server, in the lesson call's own gate.

## 6. The WhatsApp link

**Address.** For an invitee of kind `student`, and only when the new setting is on and a family address
is configured: `https://<family host>/join/<token>?m=<meeting id>&s=<student id>`. General, phone and guest
links stay `/m/<token>`; an invited teacher's opens the staff app (docs/72 Part 6).

- The setting is **off by default** and separate from `family_meetings_in_app`. It is turned on only after
  phones have the update: an older app shows such a link as invalid.
- The family address comes from `WEB_ORIGIN` by a stated rule, or there is none and `/m/` stays. Never
  import a production address into the API.
- `meeting-invite.flow.ts` is one line under the cap, so link building moves to its own file. Resend uses
  the same builder.
- One parser for the shape lives in `packages/shared/src/schemas/links`: a token is exactly 43 base64url
  characters and both ids are uuids. The API, the family web and the app use it.

**Family web.** `/join/<43 characters>` goes to `<staff origin>/m/<token>` before any login guard, for
everyone. The target is built from the matched token and the configured origin only. A uuid behaves as
today, and every other value still goes to `/portal`.

**App.** `link-path.ts` keeps the two ids. The existing link screen then opens the meeting room with home
beneath it, when the student belongs to this login and rooms are in the app; a running room wins. In
every other case, signed out included, it opens `/m/<token>` in the browser at once.

**A bug to fix on the way.** «افتح في المتصفح» on the invalid-link screen opens an address the app itself
claims, so by the documentation it can come straight back. Name the browser package when opening it
(`expo-web-browser`), for every claimed link, and prove with a test that it never opens a claimed address
without one.

## 7. An admin's PDF

`POST /books/own/upload-url` answers 403 `not_a_teacher` to an admin without a teacher record. With
`books.manage` and no teacher record, the upload becomes an unassigned library book created by that
admin. A teacher's upload stays theirs alone, and a caller with neither is still 403. Give
`not_a_teacher` its own words in both languages.

## 8. Migrations

Expand only, numbered just above develop's newest at the last merge of develop: the new push kind alone in
its own file, then the partial index on `meeting_invitees (student_id, meeting_id)` and the
`meeting.changed` trigger, whose function no client may execute. Settings follow the way the last settings were added. Load
`supabase-postgres-best-practices` before writing them.

## 9. Behaviour and its test

Every line starts as a failing test.

- Running read: instant, scheduled inside, before and after its window, ended, cancelled, revoked,
  cancelled invitee, too old, several at once, none.
- The read and the join agree for each of those rows at the same instant.
- Another family's student is 404 with no meeting read; listed in `owned-routes.json`.
- Bar on both kits: appears at `opens_at`, leaves at `closes_at`, words before and after the start, join,
  busy, refused, hidden over a running room; right to left, dark, 44 px.
- SQL: ending, cancelling and moving a meeting each enqueue one event; moving away and back enqueues two;
  a title change none; clients cannot call the function.
- Listener: delivered twice gives the same rows; no student invitee writes nothing.
- An UPDATE of an invite card refreshes the read on both kits; an UPDATE of a lesson card still does not.
- `database-set-live.api.spec.ts`: a guardian login hears an UPDATE with equal values in its own child's
  chat, and nothing of another child's. Ordinary CI has no Realtime, so no other spec may claim this.
- Push: first staff arrival tells each login once; a guest's, a family's and an unknown identity's arrival
  none; second arrival none; rule off none, with the staff rule on; ended, cancelled, revoked none; moved
  again tells again; late invitee told; a failed push still acknowledges the webhook.
- Permission and reader tests use a guardian and a child login as they really are, not a fake that may
  receive everything.
- The bell list and its unread count leave the new kind out, so a page parses in installed apps.
- Tap: started the app, warm, twice; opens the meeting once.
- Chat join and `openLive`: classroom lesson, Meet lesson, unknown lesson, failed read, slow read, no
  link yet, already in a room.
- Ring and call refused for a Meet lesson, unchanged for a classroom lesson.
- Link parser: exact shape, 42 and 44 characters, bad ids, missing ids.
- API links: student with the setting on, off and with no family address; phone, general and staff
  links; resend.
- Family web `/join`: signed out, family, staff; malformed; an empty staff origin has a defined result.
- App link: one child, several, another family's student, signed out, rooms off, room running, cold start.
- Admin upload: no teacher record with and without `books.manage`; a teacher's own stays private.
- End to end (desktop and phone size): invite a test student to an instant meeting, open the family chat,
  see the bar; end the meeting, reload, the bar is gone.

# 31 — Family portal and student channel

Owner, 2026-10-27: «a basic portal: upcoming lessons with the join link, lesson reports, the package (lessons
left, renewal date); a web page that works on the phone browser». Families reach it only once family sign-in
(docs/30, branch `cloud/family-auth`) ships and its flag is on: a guardian signs in by phone + WhatsApp code
(`guardians.profile_id`, base role `guardian`, also an adult student who is their own contact,
`students.contact_is_self`), a child by `students.code` + password (`students.profile_id`, base role `student`).
This document builds against those roles and links only; it never touches sign-in, `/login`, `/set-password`
or the auth endpoints.

## 1. Portal (PR «portal: the family's lessons, reports and package»)

### Decisions

1. **One page, phone first.** `/portal` is the portal shell's home (`PortalShell` → `AppShell homePage`), no
   child routes (the routes folder is at its cap). Mobile-first card list, RTL, the app's design language
   (docs/07): a student switcher, then three tabs «الحلقات القادمة» · «تقارير الحلقات» · «الباقة».
2. **Who sees what.** A guardian login sees every student of that guardian («أبنائي»); a student login sees
   only itself; an adult who is their own contact reads «حسابي» (`contact_is_self`, read through `to_jsonb` so
   the code works before and after docs/30 adds the column). Scope = `portal_students_of(profile)` (migration
   790, service role), decided by the profile's role in the database, empty for a disabled profile.
3. **Access key.** The portal roles hold no matrix permission (migration 433). The routes carry the new scope
   key `self.portal` (`area: 'self'`, follows the base role guardian/student, never grantable), like
   `self.teacher`. `access-before.json` records the seven handlers as `["guardian","student"]`.
4. **«الحلقات القادمة».** The next 14 days (`PORTAL_LESSON_DAYS`) plus the lesson whose room is still open,
   moved-away lessons left out. Time on the student's clock (`students.tz`), the Riyadh time under it. Teacher
   display name, status chip. «ادخل الحلقة» only inside the join window (`settings.join_opens_before_min /
   join_closes_after_min`), re-read every 30 s so it turns on by itself.
   - **Our classroom** — the reminders' rule (`reminders.links.ts roomFor`): a platform lesson
     (`usesPlatform(teacher.meeting_mode, settings.meeting_link_auto)`), or a lesson with no link of its own,
     once LiveKit is configured; a platform lesson never falls back to a fixed link (no LiveKit → no way in).
     `POST /portal/students/:id/lessons/:lessonId/join` → `StudentLinkService.portalJoin`: the same guest
     admission the student's own link gives (`/s/<token>`), for that lesson of that student only, refused
     outside the window (403 `join_not_open_yet` + `opens_at`, 410 `join_closed`), rate-limited per login
     and lesson (429), and admitted through THE `(lesson, student)` row of `lesson_join_links` (migration 191)
     found or created once, so a removal from the room (`classroom_blocks.join_link_id`) holds and no token
     leaves the API: the `/join/<token>` the reminder sent on WhatsApp keeps working beside it. The room opens
     in the portal itself, covering the page. (Review fix: a first version re-tokened that row for a URL,
     which killed the WhatsApp link.)
   - **External**: the student's `meeting_link_override` on a one-student lesson, else the lesson's own link;
     the API sends it only while the window is open.
5. **«تقارير الحلقات».** Reports already sent to the family (`status = submitted`, `pdf_status = ready`,
   `sent_at` set): the same PDFs, newest first. The list carries no link; each tap mints a signed URL: a PDF
   lives 5 minutes (`SIGNED_URL_SECONDS.portal`), a recording an hour (a player keeps range-requesting it);
   the web opens a blank tab inside the tap (`opener` cleared) and points it at the URL (phones block a tab
   opened after an await). A recording is offered only when staff switched
   `visible_to_student` on (default off), it is finished, and the lesson had one student.
6. **«الباقة».** The newest package (as alerts and the admin balance read it): package name, lessons left over
   all packages (`studentRemaining`, the admin's number), lesson length, start, renewal date, a family-worded
   status chip («بانتظار التفعيل» for `unpaid`); a negative balance reads 0. No price, payment, invoice or
   currency. «تواصل معنا للتجديد» opens `wa.me/<chat line>`: the chat role's default number in module mode
   (`wa_numbers`), else the last good line check of the chat line (`wa_line_health`); an academy on one
   number (no separate chat line) uses the notifications line; hidden while no number is known. Never
   hard-coded.
7. **Whitelists.** Every response is mapped field by field: no teacher phone or email, meeting mode, note,
   reason, money, storage path or other family. Tests walk every key of every portal response.

### API

| Route | Answer |
|-------|--------|
| `GET /portal/me` | `{ kind, students[], renew_url }` |
| `GET /portal/students/:id/lessons` | `{ lessons[] }` with `way_in`, `meeting_url` (open window only), `window` |
| `POST /portal/students/:id/lessons/:lessonId/join` | the room join (`RoomJoinResult`); 404 / 409 `not_classroom_lesson` / 403 / 410 / 429 / 503 |
| `GET /portal/students/:id/reports` | `{ reports[] }` with `recording_id` |
| `POST /portal/students/:id/reports/:reportId/url` | `{ url, expires_at }` (5 min) |
| `POST /portal/students/:id/recordings/:recordingId/url` | `{ url, expires_at }` (1 h, playback) |
| `GET /portal/students/:id/package` | `{ package | null }` |

Another family's (or, for a student login, a sibling's) id is 404 `student_not_found`, the answer of an
unknown id. The POSTs are logged by the activity log like every mutation.

### Database (migration `20261027000790_portal_scope.sql`)

- `portal_student_ids()`: the caller's students by `auth_role()` (null when disabled).
- The old guardian row policies of migrations 003, 071, 120, 121, 122 exposed whole rows (staff notes, cancel
  reasons, prices, payments; `guardians_self_read` the guardian's own staff notes) and are dropped; their
  helpers (`my_student_ids`, `is_my_child_*`) are no longer executable by clients. A portal login that calls
  PostgREST directly reads only whitelisted definer views: `portal_students`, `portal_guardians` (own row:
  name and tz), `portal_lessons`, `portal_reports`, `portal_packages`, `portal_recordings` (the
  `student_self` pattern of migration 288), and report PDFs in storage through `storage_reports_portal_read`
  (sent, ready reports of the scope). Checked against a local stack when written: a guardian sees exactly
  their students and none of the base tables, a student login never a sibling's lesson. Family sign-in
  (docs/30) reads the guardian row through the API (service role), so the drop does not touch it.
- `portal_students_of(profile)`: the API's scope read, service role only. Expand-only otherwise; writes no row.

## 2. Student channel (PR «student channel: a teacher–student chat watched by the assistant»)

Owner, 2026-10-27: «When the assistant registers a student it opens a chat channel between teacher and
student that is monitored by assistant and all authorized users.»

Owner, 2026-10-29: «chat between teacher and student will be using socket it will not use whatsapp» and
«Assistant assigns the student to the teacher when the student take the trial and decided to subscribe so he
can start chatting with the teacher this is if in case the student had no guardians». Decisions 2, 3, 6 and 8
below are updated accordingly (migrations `20261029000971`–`972`).

### Decisions

1. **In-platform messaging, not WhatsApp.** The WhatsApp Cloud API has no usable groups, and teachers already
   see the family's WhatsApp thread in teacher mode. The channel lives in our database and our apps; nothing
   is sent on WhatsApp.
2. **One channel row per student, created at registration; OPEN only after the subscription** (owner
   2026-10-29). The channel is open when the student is subscribed (status past the trial: not `new`,
   `trial` or `pending_subscription`; the payment moves a trial student to `active`) AND the assistant
   assigned the teacher (`students.teacher_id`, docs/16 row 38). Rule: `channel_is_open` (SQL, RLS) and
   `channelOpen` (`@ab/shared`, API). Closed: the teacher and the family get an empty page with `open: false`
   (no message listed), the apps show «تُفتح المحادثة مع المعلم بعد الاشتراك» instead of the composer, a
   post or a read mark is 409 `channel_not_open`, unread is 0, and the teacher's list leaves the student
   out; monitors still read (with «المحادثة مغلقة أمام المعلم/ة والأسرة…»). Losing the teacher
   (`teacher_id` cleared) closes it again. The row itself: a trigger on `students` INSERT opens it, whatever the
   path (sales registration, admin form, booking, import); one idempotent insert…select opened it for every
   existing student (new rows only). `merge_students` moves the merged student's messages into the kept
   channel.
3. **Participants** (read and write, on an open channel): the family side is the guardian's login
   (`guardians.profile_id`) and the student's own login (`students.profile_id`), a child's included (owner
   2026-11-16: «the child can chat normally»; this replaced the 2026-10-29 guardian-only rule and its 403
   `channel_guardian_only`; migration `20261116000100_child_chat` opens `can_read_channel` and
   `presence_can_watch` to it). The teacher side is the student's CURRENT teacher(s): `channel_teacher_ids(student)` = the assigned teacher
   (`students.teacher_id`) or the teacher of an open lesson of the student running now or starting within a
   day (a substitute on the day; a lesson booked weeks ahead with another teacher grants nothing yet). It is the
   current part of the teacher scope (`teacher_student_ids`, migration 165), whose 90-day look-back keeps
   reports readable but must not keep a chat: a teacher change moves access at once — the new teacher reads
   the whole history, the old one nothing. The assistant in the chat's ONE seat is a participant too (owner
   2026-11-16: «yes it can write also»; seat rule below):
   she writes as `sender_role = 'sales'` (migration `20261116000200_channel_sales_sender`), marks read, and
   edits / deletes her own messages; the others see her name and «مسؤول المتابعة». On a closed channel she
   still reads the history as a monitor (decision 2). Another assistant is 404.
   **One assistant seat per chat** (owner 2026-11-16: «any assistant can subscribe to the chating channel but
   only 1», «who brought the student have the priority»; migration `20261117090200_channel_seat`):
   `student_channels.assistant_id`, started with `students.brought_by`; any assistant takes a free seat (a
   holder no longer `sales` counts as free), the bringer takes it from anyone, otherwise 409
   `channel_seat_taken`; the holder leaves it. The seat is not ownership: no money, lead or commission scope.
4. **Monitors are read-only**: anyone holding the permission `student_channels.monitor` (catalog, area
   messaging; the system admin by default, grantable to custom roles). A monitor has no send route: a post
   from a monitor is 403. Every monitor screen says «للاطلاع فقط».
5. **Text only**, 1–2000 characters (trimmed), links clickable with the shared `splitLinks`.
6. **Live over a socket, never WhatsApp** (owner 2026-10-29). Supabase Realtime `postgres_changes` (INSERT on
   `channel_messages`, filtered `channel_id=eq.<id>` from the page's `channel_id`); the table joins the
   `supabase_realtime` publication (migration 971) and Realtime tells each subscriber only what RLS
   (`can_read_channel`) lets them read, so it works behind both API copies with no new server. A new row is a
   nudge: the thread re-reads through the API (`subscribeChannelMessages`, `@ab/client-core`). The poll stays
   as the fallback: 60 s while the socket is joined (`CHANNEL_LIVE_FALLBACK_MS`), 15 s while it is down;
   mobile joins only while the screen is shown and the app is in the foreground, and TanStack's focus refetch
   catches up on return. Only a participant's open thread joins the socket; monitors, the lists and the
   badges keep polling as before (RLS tells only the admin and the seat holder among monitors). Threads open on the newest message (web scrolls to it, mobile is an inverted
   list); a time shows its day when it is not today. Unread counts per participant
   (`channel_reads.last_read_at`), counting the other side only: a teacher counts the family's and the
   assistant's messages (never a co-teacher's), the family the teacher's and the assistant's, the assistant
   the teacher's and the family's. Opening a thread marks it read up to the newest message shown
   (`POST …/read { at }`, never later than now), so a message that arrives after the screen read stays
   unread; a monitor never marks anything read. On the phone a message that arrives while the reader is
   scrolled up waits behind a «رسائل جديدة» button and is marked read only once the newest was on the
   screen; a tapped notice of a chat that is already open brings its list to the newest message.
7. **Notifications** (owner 2026-11-16 «all 4 will receive the message»): every message pushes kind
   `channel_message` to everyone in the chat but its writer: the current teacher(s), the guardian and the
   student logins (only while `family_chat_enabled` is on; a child too) and the seat holder (one
   assistant, none while the seat is free). Never an admin. Its catalogue row follows the notification
   settings (off → nothing, bell only → no device push). The bell row reads «رسالة في محادثة {student}» /
   «{name}: {text}» (up to 80 characters) and opens that chat (teacher, assistant, family app). No WhatsApp.
   The phone push is urgent (FCM high priority, `expo-kinds.ts`) and so is the browser push (`Urgency: high`,
   `web-push.urgency.ts`), so neither waits for a sleeping phone; it never starts the inbox sync of docs/43 §5.
   With an app open the push shows and sounds too, over a lesson room as well, except while that very chat is
   the screen in front (its socket is joined: `isOpenChatPush`, `@ab/mobile-kit`), and the chat, its unread
   count, the teacher's list and the bell are read again as it arrives. While the family app holds a room, a
   tapped message opens the room's own chat sheet, never the chat page over it. A phone switched off while
   offline is taken off the server at the app's next start.
8. **Trial students: no chat in the trial** (owner 2026-10-29, answers the open question). The channel opens
   only after the subscription and the assignment (decision 2), matching the WhatsApp rule (no teacher ↔
   family chat before the subscription, owner 2026-10-11).

### API (`apps/api/src/modules/teaching/student-channels`)

| Who | Routes | Key |
|-----|--------|-----|
| Teacher | `GET /teachers/me/channels` (my current students, last message, unread), `GET/POST /teachers/me/channels/:studentId/messages`, `POST …/read` | `self.teacher` |
| Family | `GET/POST /portal/students/:id/channel/messages`, `POST /portal/students/:id/channel/read`, `GET /portal/students/:id/channel/unread` | `self.portal` |
| Admin monitor | `GET /students/:id/channel/messages` | `student_channels.monitor` |
| Seated assistant | `GET/POST /sales/students/:id/channel/messages`, `POST …/read`, `GET …/unread`, `PATCH/DELETE …/messages/:messageId` (the seat holder only); `GET/PUT/DELETE …/channel/seat` (any assistant: read, take, leave) | `self.sales` |

`GET …/messages?before=<iso>` pages back 50 at a time, newest page first. A message view is
`{ id, body, sender_role, sender_name, mine, created_at }`: names only (the teacher's display name, the
student's or guardian's name), never a phone, email or profile id; a page also carries `student_name` (the
header), `open` (decision 2) and `channel_id` (the Realtime filter, decision 6). RLS lets a direct PostgREST
or Realtime reader see `sender_profile_id` (a uuid, no personal data); the apps read the data through the API
only (the socket is a nudge).

### Database (`20261028000800_student_channels.sql`, `20261028000801_push_kind_channel.sql`)

Numbered 800–801 on the `20261028` prefix: family sign-in (docs/30) landed its 770–775 on that prefix first, and the
migration check refuses a new file that sorts before the base branch's latest.


`student_channels (id, student_id unique, created_at)`, `channel_messages (id, channel_id, sender_profile_id,
sender_role, body check 1..2000, created_at)`, `channel_reads (channel_id, profile_id, last_read_at, primary
key both)`. RLS on all three: a participant, the seat holder and the admin read
(`can_read_channel`); a profile reads its own read marks; no client writes (the API is the writer). Checked
against a local stack when written: the trigger, the backfill, a teacher change, another family refused, a
merge.

`20261029000971_channel_after_subscribe.sql` (owner 2026-10-29): `channel_is_open(student)`; `can_read_channel`
gates the teacher and the family on it (monitors unchanged) and lets a student login in only with
`contact_is_self`; `teacher_channel_student_ids` keeps open channels; `channel_messages` joins
`supabase_realtime` (guarded). `20261029000972_assign_student_teacher.sql`: `assign_student_teacher` (docs/16
row 38). Rollback notes at the end of each file. SQL spec: `e2e/tests/sales/channel-after-subscribe.sql.spec.ts`.

### Apps

- Web: teacher «رسائل الطلاب» (`/teacher/messages`); the portal tab «المحادثة مع المعلم/ة»; the admin's student
  page opens the read-only thread; the assistant's «طلابي» rows open the thread with its composer.
- Mobile (JS only, OTA): teacher «المزيد» → «رسائل الطلاب» (list + thread); the admin's student file opens the
  read-only thread; the assistant's «طلابي» rows open the thread with its composer.

### Edit and delete (owner 2026-10-30: «also add edit and delete message ability»)

WhatsApp's Cloud API (so Kapso and the CRM drivers) cannot edit or revoke a sent message; only the
WhatsApp Business app can (those arrive as `smb_message_echoes` edit / revoke, migration 992). So:

| Chat | Who | What |
| --- | --- | --- |
| In-app channel | the sender | «تعديل» own text ≤ 15 min; «حذف للجميع» own message ≤ 48 h |
| In-app channel | the admin (`/students/:id/channel`) | «حذف للجميع» any message (moderation) |
| WhatsApp chat | admin, sales (`inbox.send`, not teacher mode) | «حذف من المنصة»: hidden for staff only |
| WhatsApp chat | the admin | «إظهار» a hidden message again |

- Rules live in `packages/shared/src/messaging/message-actions` (`channelActions`, `canHideMessages`,
  `canUnhideMessages`); the API enforces each one (`ChannelEdits`, `MessageHideService`). Errors:
  403 `not_your_message` / `edit_window_closed` / `delete_window_closed`, 409 `message_deleted`.
- `PATCH` / `DELETE …/messages/:messageId` on the teacher, portal and owning-assistant channel routes; `DELETE` on the
  admin's monitor route; `POST` / `DELETE /threads/:phone/messages/:messageId/hide`.
- An edit keeps the earlier text in `channel_message_edits` (admin read only, never shown); a delete
  moves the text there and leaves `body = '-'` (never served). Bubbles show «تم التعديل» /
  «تم حذف هذه الرسالة»; the teacher's list preview shows the deleted line; unread counts never move.
- The channel's Realtime subscription listens to every change (`event: '*'`), so an edit or delete
  re-reads the other side's thread at once.
- A hidden WhatsApp message is «أُخفيت من المنصة — ما زالت ظاهرة عند العميل» with who / when for every
  staff reader; its file 404s, it is never quoted or forwarded; v_threads (preview, unread) is
  untouched. Nothing is sent to WhatsApp. Every change writes an audit_log row.
- Migration `20261030000993_chat_edit_delete.sql` (expand only, idempotent, RLS on).

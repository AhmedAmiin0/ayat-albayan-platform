# 78 · Sharing in the lesson room: highlighter, watch together, big view, whiteboard, phone share

Owner, 2026-12-18. The teacher teaches with media in the room: she highlights lines on a PDF page
(saved with the lesson), plays a video everyone watches at the same second, makes any view big, and
shares her phone screen. A student does the same only when the teacher allows it. The approved
screens are on the canvas «Lesson room sharing plan» (artboards 1–6). The plan:
`docs/78-room-sharing-plan.md`.

## Decisions (owner)
- Highlights are **saved** like the rings (docs/74 «Report») and shown later in the student file.
- Video: the teacher pastes a link; play, pause, seek and stop reach everyone; late joiners start at
  the current second. A student plays one only when allowed; the teacher can stop any.
- Screen share from the phone: the staff app (the teacher first) and the family app.
- One permission place: the teacher's «الحاضرون» sheet, per person: highlight, video, screen.
- Big view: tap the teacher, yourself or a shared screen to fill the room; each person picks their
  own (phones today only zoom a shared screen).
- The whiteboard comes to the phones too (owner, same day: «dont forget the whiteboard»): the
  teacher draws from the staff app, a student draws when allowed, from either app.
- Video source was not answered: YouTube and direct https video links. Phones play direct links by
  OTA; YouTube on phones needs a web view, so it ships with PR 3's store build.

## Who may do what
- Leaders (`isLeader`: teacher, admin) always may.
- The family side is `guest` (a link) and `guardian` (a family-app login). Both may be allowed.
  The rule «staff may grant a share, never a guardian» (`canGrantShare`) widens to guest and
  guardian. The mushaf rules (docs/73) stay as they are.
- Highlight and video use the topic's existing `perm {student}` message (book topic, and the new
  video topic): in a group lesson that switch covers every family seat. Screen stays per person
  (the LiveKit grant of `ShareGrantService`). The sheet shows all three per person; the first two
  say «لكل الطلاب» in a group lesson.
- Every receiver checks the sender's token role and the topic's permission state (as docs/73/74);
  nothing in a message names its sender.
- A permission lasts for the lesson. Turning it off stops the student's video at once (the
  receivers drop a student's playback when `perm` goes false) and revokes the screen grant
  (`stopRevokedShare` on web, the same on phones).

## Part 1 · Highlighter (PDF books; on top of #1581, OTA)
- Includes docs/74's PR B: the books sheet, the shared page and the rings on both phone apps.
- Tool «تظليل» beside the ring kinds; colours yellow, green, pink; the eraser removes the nearest
  ring or the band under the finger. A drag draws a band: a rectangle on the page image in 0–1
  units (x, y, w, h), at least 0.02 tall, snapped to the drag's start row height.
- Book topic gains `hl {id, p, x, y, w, h, c}` and `unhl {id}`; `sync` carries bands as well.
  Every message stays ≤ 200 bytes (`BOOK_MESSAGE_MAX_BYTES`).
- Saved by the teacher's existing batch («أضف العلامات إلى تقرير الحلقة»), so only the lesson's
  teacher writes (`not_lesson_teacher`); a student's band reaches her only if the room accepted it.
- `lesson_page_marks.kind` gains `highlight`, with nullable `w`, `h` (0–1) and `color`
  (`yellow|green|pink`); a check ties the three to `highlight`. Leaves room for PR C's verse
  locator columns (docs/74 Phase 2).
- Report: one line per page counts bands («نور البيان، صفحة 14: تظليل 2»), like the rings.
- Later view: the lesson's teacher, an admin, the lesson's student and guardian read the lesson's
  marked pages any time after the lesson: marks plus page URLs signed for 10 minutes, only for
  pages that carry a mark of that lesson. docs/74's «page URLs refused after the lesson» stays for
  every other page. Shown in the lesson's «الصفحات» tab: family app, family web, staff student
  file (canvas artboard 5).
- `books.upload_own` is granted to the teacher role by default, so every teacher may upload a PDF
  during the lesson; uploads stay private to her unless an admin shares the book.

## Part 2 · Watch together + big view (OTA)
- New LiveKit topic `video` (reliable), schemas in `packages/shared/src/schedule/video/`:
  `open {s, pos}`, `play {pos}`, `pause {pos}`, `seek {pos}`, `stop`, `tick {pos, on}`,
  `perm {student}`, `sync-request`, `sync {s, pos, on, st}`. `s` is
  `{k:'yt', id}` (11 characters `[A-Za-z0-9_-]`) or `{k:'url', u}` (https, ≤ 500 characters).
  `pos` is seconds (0–86 400, 1 decimal). Live messages ≤ 200 bytes; `open` and `sync` ≤ 800.
- Link parsing (pure, unit-tested): youtu.be/ID, youtube.com/watch?v=ID, /shorts/ID, /embed/ID,
  m.youtube.com; any other https link is a direct video. http, javascript:, data: and anything
  else are refused with «الرابط غير مدعوم».
- Never put a pasted string in an iframe: web embeds only
  `https://www.youtube-nocookie.com/embed/<id>?enablejsapi=1&playsinline=1` (IFrame Player API);
  direct links play in `<video>` (web) and `expo-video` (phones, already in both builds).
- The one who opened it leads: `tick` every 10 s while playing; a receiver more than 2 s off seeks.
  A leader may stop anyone's video; `perm` off stops a student's. Phones that cannot play a
  YouTube link (before PR 3) show «يعمل هذا الفيديو على الويب الآن» with the title and no player.
- The video takes the stage like a shared screen; cameras go to the strip.
- Big view (no switch): web `roomLayout` and phone `useParticipantGrid` take a `focused` tile
  key from the viewer's own choice; tapping a strip tile focuses it, tapping the big one or
  «إرجاع» returns to the default layout. A shared screen or the video still wins when nothing is
  focused. Web keeps `use-maximize` for full screen; phones hide the bars until tapped.
- Switch `classroom_video_enabled` (default OFF), area classroom (`packages/settings`).

## Part 4 · Whiteboard on the phones (OTA, after Part 2)
- Today the board is web only (web-kit `classroom/board`, topic `board`): strokes are 0–1 on a
  16:9 board, staff draw, a guest draws when «كل الطلاب» is on or when allowed by name
  (`allow {who}`), nothing is saved. Phones see it only as the board video (a screen-share
  track named `board`) and cannot draw.
- Move the board's logic so web and phones share it: message schemas (zod, replacing the
  hand-written checks in `model/messages.ts`) to `packages/shared/src/schedule/board/`; model,
  reducer and permissions to `packages/client-core/src/teaching/lesson-room/board/`. web-kit keeps
  only its canvas and toolbar. The wire format stays as it is, so open web rooms keep working.
- `canDraw` lets the family side draw (guest and guardian), with the same «كل الطلاب» or
  per-person permission; sales never draws.
- Phones draw the strokes themselves (react-native-svg paths, touch through PanResponder; both
  are in the store builds, so JS-only) instead of watching the video. Tools as the web:
  the 5 pen colours (theme tokens), eraser, undo own stroke; staff also open, close and clear.
- «السبورة» in the phone share sheet opens it for everyone (staff). The open board takes the
  stage like the video and can be made big. «الحاضرون» shows «الكتابة على السبورة» per person
  (the existing `allow`), beside highlight, video and screen.
- Not saved, as today.
- Switch `classroom_phone_board_enabled` (default OFF): phones show the drawn board only when on,
  otherwise the board video as today.

## Part 3 · Screen share from the phone (Android, store build)
- `@livekit/react-native` 3.0.0 runs the media-projection foreground service itself; the app
  declares `android.permission.FOREGROUND_SERVICE` (removed from `blockedPermissions`) and
  `android.permission.FOREGROUND_SERVICE_MEDIA_PROJECTION`, both apps. iOS later (Apple account).
- «مشاركة الشاشة» in the phone room's share sheet: leaders always; the family side when granted.
  A grant request («أطلب مشاركة الشاشة») shows the teacher a banner with «سماح» / «ليس الآن».
- The family app blocks screenshots (`capture-guard`), so its own screens show black in a share;
  other apps show normally. Say so in the sheet's hint.
- YouTube on phones: `react-native-webview` with the same nocookie embed, in this build.
- Switch `classroom_phone_share_enabled` (default OFF). Play Console needs a foreground-service
  declaration with a short video (owner step). Merges only with the next store build (with
  docs/76 phase B); the OTA guard refuses it until then.

## Tests (beyond each part's unit tests)
- Permission tables: each topic's rule map per role (leader, guest, guardian, sales) with perm on
  and off; `canGrantShare` for guardian.
- Migration test: a highlight row needs w, h and color; a ring refuses them; replay saves once.
- Read path: a family of another lesson gets 404; an unmarked page of the lesson is refused.
- Link parser: every form above, plus `http:`, `javascript:`, an 11-character id with `/`.
- Board: an older web client's messages parse; a guardian draws only when allowed; a phone
  stroke lands at the same 0–1 spot on the web.
- Sync: late join gets `sync`; drift > 2 s seeks; `stop` and `perm` off clear the stage.
- Staged lesson before any switch goes on: test teacher + test student on two phones and the web.

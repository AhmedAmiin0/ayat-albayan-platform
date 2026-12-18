# Room sharing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Highlighter on PDF book pages (saved), watch-together video, big view, the whiteboard on
the phones, and phone screen share in the lesson room, each a draft PR.

**Architecture:** Live state rides LiveKit data topics (`book`, new `video`) with receiver-side
permission rules, as docs/73/74. Saved highlights extend `lesson_page_marks`. Screen share reuses
the LiveKit grant of `ShareGrantService`. Big view is per-viewer layout state.

**Tech Stack:** NestJS + Supabase (api, migrations), zod (`packages/shared`), client-core models,
web-kit (React 19, LiveKit JS, YouTube IFrame API), mobile-kit (Expo, `@livekit/react-native`
3.0.0, `expo-video`; PR 3 adds `react-native-webview`).

**Spec:** `docs/78-room-sharing.md`

## Global Constraints
- CLAUDE.md rules 1–25 hold (150 lines/file, 100 chars, 3 params, no suppressions, zod at every
  boundary, imports through index.ts, component folders, TDD, Angular commit headers).
- Migrations: PR 1 `20261223000100–199`, PR 2 `20261223000200–299`, PR 4 `20261223000300–399`,
  PR 3 `20261223000400–499` (renumbered above develop's newest before it merges);
  expand-only (the migration guard of #1592), idempotent.
- Live messages ≤ 200 bytes; video `open`/`sync` ≤ 800; book `sync` ≤ `BOOK_SYNC_MAX_BYTES`.
- Arabic strings in `packages/shared/i18n/ar.json` (+ en.json), clear MSA.
- PR 1, PR 2 and PR 4: no change to any `apps/*-mobile/package.json` or `app.json` (OTA
  fingerprint stays green). PR 3 is the only native change. Merge order: #1581, PR 1, PR 2, PR 4,
  PR 3 (store build).
- Each switch defaults OFF: `classroom_books_enabled` (exists), `classroom_video_enabled`,
  `classroom_phone_board_enabled`, `classroom_phone_share_enabled`.
- Branches `feat/*`, draft PRs, label NOMERGE; owner git identity; no AI mentions in git.

## Review Focus
- A guardian login (family app) with perm on can highlight and play video; with perm off its
  messages are dropped by every receiver (test in Tasks 1 and 6).
- A pasted link with spaces, a trailing `&t=30s`, `www.` missing, or a `youtube.com/live/ID` form
  parses (Task 5); `http://` and `javascript:` are refused.
- The teacher reloads mid-video: her `sync-request` gets a `sync` from another leader or the
  student leader, else the stage clears after 5 s with no answer (Task 6).
- A highlight drawn by dragging right-to-left (RTL) or upward stores a positive w and h (Task 2).
- A page with only highlights (no rings) still appears in the later view and the report (Task 3).

---

## PR 1 · `feat/lesson-books-highlight` (base `feat/lesson-books`, #1581)

### Task 1: Family-side roles in the book rules
**Files:** Modify `packages/client-core/src/teaching/lesson-room/mushaf/model/mushaf-permissions.ts`
(add `isFamilySide`), `packages/client-core/src/teaching/lesson-room/books/model/book-permissions.ts`;
`packages/schedule/src/classroom/moderation/moderation.ts` (`canGrantShare` target guest|guardian).
**Produces:** `isFamilySide(role: JoinRole | null): boolean` (guest, guardian).
- [ ] Test `book-permissions.test.ts`: `hl`, `unhl`, `mark`, `point` allowed for `guardian` and
  `guest` only when `studentPerm`; never for `sales`; leaders always.
- [ ] Test `moderation.test.ts`: `canGrantShare('teacher','guardian') === true`,
  `canGrantShare('sales','guest') === false`. Run, see red, implement, green, commit.

### Task 2: Band messages and state
**Files:** Modify `packages/shared/src/schedule/books/book-messages.schemas.ts`,
`.../books/model/{book-reducer,book-handlers,book-sync,book.types,nearest-mark}.ts`; create
`.../books/model/band.ts` (pure).
**Produces:** messages `hl {id, p, x, y, w, h, c}`, `unhl {id}`; `c` = `z.enum(['yellow','green',
'pink'])` named `bandColor`; `sync` gains `hb: [id, p, x, y, w, h, c][]`;
`type PagePoint = { x: number; y: number }` (0–1), `type Band = { x, y, w, h: number; c: BandColor }`,
`bandOf(start: PagePoint, end: PagePoint, rowH: number): Band` (normalises direction, clamps 0–1,
min h 0.02).
- [ ] Tests: schema refuses w = 0 and x + w > 1; a full `hl` encodes ≤ 200 bytes; reducer adds,
  removes, syncs bands; `bandOf` from a right-to-left upward drag gives positive w, h; eraser
  picks the band under the point before the nearest ring.

### Task 3: Save, report and later view (api + db)
**Files:** Create migration `20261223000100_page_mark_highlights.sql` (kind `highlight`, nullable
`w`, `h`, `color`, check, `save_page_marks` accepts them),
`20261223000110_books_upload_own_teachers.sql` (grant `books.upload_own` to the teacher role);
modify `apps/api/src/modules/reporting/page-marks/*` and `PageMarkInput` in `@ab/shared`;
create route `lessonBookPages` `GET /lessons/:id/book-pages` in the page-marks module.
**Produces:** `GET /lessons/:id/book-pages` → `{ pages: { book_id, title, page, version, url,
marks: StoredPageMark[] }[] }`; readers: lesson teacher, admin, the lesson's student (guest
link principal) and guardian; URLs signed 10 min; only pages with a mark of that lesson.
- [ ] Tests: migration test (row rules, replay saves once); service tests for each reader and a
  family of another lesson (404); page-lines counts «تظليل N»; a highlight-only page is listed.

### Task 4: Tools on four surfaces
**Files:** web-kit book stage + toolbar (beside the ring kinds); mobile-kit room books (docs/74
PR B: sheet, page, rings) + the same tool; «الصفحات» tab in family-mobile, family-web and the
staff student file lesson view, reading `lessonBookPages` through a client-core query option;
the «الحاضرون» sheet (web + phones) gains the per-person «التظليل على الصفحة» switch (book `perm`).
- [ ] Component tests: the tool row shows «تظليل» + 3 colours; a drag sends one `hl`; a student
  without perm sees no tool; the later view draws bands and rings at their 0–1 spots.
- [ ] Design review stage (heuristic-evaluation, design-qa-checklist, critique-brand-consistency)
  against canvas artboards 1 and 5; then full verify and CI green.

## PR 2 · `feat/room-video` (base `develop`)

### Task 5: Video messages and link parsing
**Files:** Create `packages/shared/src/schedule/video/{video-messages.schemas,video-link}.ts` +
tests; export through the package index.
**Produces:** `VIDEO_TOPIC = 'video'`, `videoMessage` union (spec Part 2), `videoSource` schema and
`type VideoSource = z.infer<typeof videoSource>`,
`parseVideoLink(text: string): VideoSource | null`, `youtubeEmbedUrl(id: string): string`.
- [ ] Tests: each YouTube form incl. `live/`, `m.`, `&t=30s`, surrounding spaces; direct https
  `.mp4` and `.m3u8`; refuse `http:`, `javascript:`, `data:`, > 500 chars; sizes ≤ 200 / 800.

### Task 6: Video model in client-core
**Files:** Create `packages/client-core/src/teaching/lesson-room/video/model/` (state, reducer,
permissions, sync, drift) + `use-room-video.ts`.
**Produces:** `useRoomVideo(room)` → `{ source, playing, pos, canControl, open, play, pause,
seek, stop, setStudentPerm }`; drift rule `needsSeek(local, remote): boolean` (> 2 s).
- [ ] Tests: role × message table (leader, guest, guardian, sales; perm on/off); late join gets
  `sync`; `perm` off clears a student's video; no `sync` answer in 5 s clears the stage.

### Task 7: Players, stage and big view
**Files:** web-kit: video stage (IFrame API for `yt`, `<video>` for `url`), share sheet entry,
`flow/spotlight.ts` `roomLayout(tiles, board, { spotlight, focused })`; mobile-kit: video stage
(`expo-video`; YouTube card until PR 3), share sheet, `live/ParticipantGrid/use-participant-grid.ts`
focus any tile; «الحاضرون» gains «تشغيل فيديو للجميع» (video `perm`) and, on web, the existing
screen grant in the same row; settings key `classroom_video_enabled` (migration 20261223000200).
- [ ] Tests: `roomLayout` puts the focused tile on stage and a screen/video wins when nothing is
  focused; phone grid focuses a camera tile and returns on «إرجاع»; the sheet hides video when
  the switch is off. Design review against artboards 2, 3, 4, 6; full verify; CI green.

## PR 4 · `feat/phone-whiteboard` (base `feat/room-video`)

### Task 9: Shared board logic, then the board on phones
**Files:** Create `packages/shared/src/schedule/board/board-messages.schemas.ts` (zod, same wire
format) and `packages/client-core/src/teaching/lesson-room/board/` (model, reducer, permissions,
sync); web-kit `classroom/board` imports them and drops its copies; mobile-kit room board stage +
tools; share sheet entry «السبورة»; «الحاضرون» row «الكتابة على السبورة»; settings key
`classroom_phone_board_enabled` (migration 20261223000300).
**Produces:** `canDraw(who, perms)` accepting guest and guardian; `boardMessage` schema;
`useRoomBoard(room)` for phones → `{ state, canDraw, draw, undo, clear, open, allow }`.
- [ ] Tests: every web message shape of today parses with the new schema (fixtures from the web
  tests); guardian draws only with «كل الطلاب» or `allow`; sales never; a phone stroke's points
  stay 0–1 at any screen size; the board takes the stage and can be focused; the switch off shows
  the board video as today. Design review; full verify; CI green.

## PR 3 · `feat/phone-screen-share` (base `develop`, NOMERGE until the store build)

### Task 8: Native config and share on phones
**Files:** `apps/staff-mobile/app.json`, `apps/family-mobile/app.json` (permissions), both
`package.json` (`react-native-webview`), mobile-kit share sheet + request banner + revoked-stop,
settings key `classroom_phone_share_enabled` (migration 20261223000400).
- [ ] Tests: the sheet offers «مشاركة الشاشة» to leaders, to the family side only when granted;
  a revoked grant stops the local share; the request banner sends one request; YouTube plays in
  the web view. `native-changes.mjs` reports a native change; PR body lists the owner's Play
  Console declaration step.

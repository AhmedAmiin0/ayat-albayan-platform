# 74 · Lesson books: Nour Al-Bayan and uploaded PDFs in the live lesson

Owner asks of 2026-12-17: add Nour Al-Bayan to the lesson room like the Quran page (docs/73); let
staff upload a PDF and add it to the teacher's lesson options; a teacher may have several books.
Every phone change after staff 0.9.0 (versionCode 9) and family versionCode 13 ships by OTA.
Canvas: https://claude.ai/artifact/UQYWRz1EBKicMBf5bHzZTn

Migration stamps `20261220000100–199`. Branch `feat/lesson-books`: PR A (db, api, render job,
admin library and room on web), then PR B (both phone apps, OTA only).

## Phases
1. **Book library with PDF pages** (this build). Nour Al-Bayan arrives first as the academy's own
   PDF through it; any other book or worksheet the same way.
2. **Retyped Nour Al-Bayan**, marks on one letter or syllable: only once the academy sends its copy
   as the source, typed, proofread by a teacher, its switch OFF until checked. The book is
   copyrighted: its text lives in the DB (`lesson_book_pages`, cells as jsonb), never in this
   public repo or on a static web host. Not built now.

## Library
- `lesson_books`: id, title, kind (`pdf`; `text` in phase 2), status (`processing`, `ready`,
  `failed`) with a failure reason, page_count, version (sha256 of the file), audience
  (`all_teachers`, `chosen`, `owner`), owner_teacher_id (own uploads), enabled, created_by, times.
- `lesson_book_teachers` (book_id, teacher_id), primary key on both. RLS on both tables.
- The Quran stays built in (docs/73), not a row: the sheet lists it first when its switch is on.
- Permission keys, area `classroom` in `packages/catalog/src/permissions/catalog.data.ts`:
  `books.manage` (upload for others, assign teachers, rename, disable; seeded to admin) and
  `books.upload_own` (a teacher uploads books only they see; granted by the admin, seeded to no
  one). The roles screens (web and the admin phone app) list both.
- Staff web «مكتبة الحلقات» under admin: list, upload, assign (all teachers or chosen ones),
  enable switch, retry a failed book. The admin phone app lists books and toggles them.
- Disabling hides a book from every picker; nothing is deleted, and old reports keep its title.

## PDF to pages (server only)
- Upload: a new private bucket `lesson-books` (docs/45; its cap and type list in
  `store/bucket-rules.ts`, `application/pdf` only); the API signs a PUT to
  `<id>/<version>/source.pdf`. `books_max_mb` (default 60, under the files host's 64 MB wall) and
  `books_max_pages` (default 400) are settings. On «uploaded» the API reads the first bytes
  (`%PDF-`), never trusting the name or the client's type, then queues the job.
- Job `books.render` (pg-boss, singleton key `book:<id>:<version>`, so a repeat does nothing new):
  `pdfinfo` for the page count, then `pdftoppm -jpeg -jpegopt quality=80 -scale-to-x 1280
  -scale-to-y -1` one page at a time (poppler-utils is already in the API image), thumbnails at
  320 px, and `manifest.json` with each page's width and height. A locked or broken file ends
  `failed` with «الملف محمي أو تالف»; retry re-queues the same key.
- Pages are private. `GET /lessons/:id/books/:bookId/pages?from&to` (at most 5 pages) returns URLs
  signed for 10 minutes to the lesson's teacher and the lesson's student and guardian, and only for
  a book that teacher may open. A page key holds the version, so a page never changes: the files
  host sends `Cache-Control: private, max-age=31536000, immutable` for the `lesson-books` bucket
  (deploy/staging/lb/Caddyfile), and clients cache pages by `bookId:version:page`.

## In the room (extends docs/73)
- A title chip «نور البيان ▾» above the shared page opens the teacher's «الكتب» sheet: the Quran,
  then every ready, enabled book open to that teacher, most recent first, with a search field past
  8 books. With `books.upload_own`, «رفع ملف PDF» at the end (web file input; staff phone through
  expo-document-picker, already in build 9).
- LiveKit topic `book`, same envelope and rules as `mushaf`: `open {b, v, p}`, `goto {p}`,
  `mark {id, p, x, y, k}`, `unmark {id}`, `point {p, x, y}`, `perm`, `sync-request`, `sync`. x and
  y are 0–1 on the page image, so a mark lands on the same spot on any screen. `k` is docs/73's
  `markKind` (mistake, tajweed, note), reused, not re-declared. Each message ≤ 200 bytes; the
  receiver checks the sender's LiveKit identity as docs/73 does.
- A tap with a kind selected places a ring there; the eraser removes the nearest ring within 24 px;
  a note opens a one-line field. A drawn rectangle later, if teachers ask.
- Web: `<img>` plus an SVG layer. Phones: RN `Image` sized from the manifest plus
  react-native-svg (already in both builds), taps through the kit's pressable. No new package with
  native code: PR B must leave every `apps/*-mobile` package.json and app.json unchanged, and the
  OTA job's fingerprint check stays green.
- Switch `classroom_books_enabled`, default OFF; turned on after the staged lesson below.

## Report
- `lesson_page_marks`: id (the mark's uuid, so a repeated batch saves once), lesson_id,
  student_id, book_id, book_version, page, x, y, kind, note, by, at UTC. RLS, index on lesson_id.
- «أضف العلامات إلى تقرير الحلقة» → `POST /lessons/:id/page-marks`: one batch (≤ 500), idempotency
  key, lesson teacher only. Event `lesson.page_marks.saved` → the report form pre-fills one line per
  book page («نور البيان، صفحة 14: خطأ 2، ملاحظة: …»); the teacher can remove any; the PDF report
  prints the same lines (no page image in v1).

## Tests
- Unit: render job (manifest, page count, a repeat changes nothing, broken and locked files),
  permission matrix, marks reducer, x/y round trip at three screen sizes. Stryker on the marks
  service and the store.
- API and RLS: a teacher sees assigned, own and all-teacher books only, enabled and ready; another
  teacher's own book is 403; page URLs refused to another family and after the lesson; a disabled
  book is hidden while old reports keep its title; a repeated marks batch is saved once.
- e2e: the admin uploads a 3-page PDF, it turns ready, is assigned to the test teacher; the teacher
  opens it in a lesson, the student follows, a mark shows live, marks reach the report and its PDF.
  jest-expo for the phone sheet and page. Design review with the three skills.
- Performance (docs/73's classroom job): page turn on the student p95 ≤ 400 ms with ± 1 page
  prefetched; mark p95 ≤ 250 ms; a page image ≤ 250 KB.

## Order
1. This doc merged. 2. Routine: PR A, then PR B. 3. The academy uploads its Nour Al-Bayan PDF; a
   staged lesson with the test teacher and test student on two devices. 4. Switch ON.
5. Phase 2 only after the academy's copy arrives.

## Defaults the owner can change
- Teachers cannot upload until the admin grants `books.upload_own`.
- 60 MB and 400 pages per PDF; pages as 1280 px JPEG.

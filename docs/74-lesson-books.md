# 74 · Lesson books: uploaded PDFs and typed classics in the live lesson

Owner asks of 2026-12-17: add Nour Al-Bayan to the lesson room like the Quran page (docs/73); let
staff upload a PDF and add it to the teacher's lesson options; a teacher may have several books.
Owner decision of 2026-12-18: public domain classics are typed into the platform in the academy's
style, so a teacher marks a word or a letter; books that need permission stay PDFs.
Every phone change after staff 0.9.0 (versionCode 9) and family versionCode 13 ships by OTA.
Canvas: https://claude.ai/artifact/UQYWRz1EBKicMBf5bHzZTn

Migration stamps `20261220000100–199`. Branch `feat/lesson-books`: PR A (db, api, render job,
admin library and room on web), then PR B (both phone apps, OTA only). Phase 2 adds PR C and PR D.

## Phases
1. **Book library with PDF pages** (this build). Nour Al-Bayan arrives first as the academy's own
   PDF through it; any other book or worksheet the same way.
2. **Typed public domain books** (Phase 2 below). Nour Al-Bayan and every other modern book stay
   PDFs: the academy uploads its own copy; no modern book is ever typed or kept in this repo.

## Library
- `lesson_books`: id, title, kind (`pdf`; `text` in phase 2), status (`processing`, `ready`,
  `failed`) with a failure reason, page_count, version (sha256 of the file), audience
  (`all_teachers`, `chosen`, `owner`), owner_teacher_id (own uploads), enabled, created_by, times.
- `lesson_book_teachers` (book_id, teacher_id), primary key on both. RLS on both tables.
- The Quran stays built in (docs/73), not a row: the sheet lists it first when its switch is on.
- Permission keys, area `classroom` in `packages/catalog/src/permissions/catalog.data.ts`:
  `books.manage` (upload for others, assign teachers, rename, disable; seeded to admin) and
  `books.upload_own` (a teacher uploads books only they see; every teacher holds it since docs/78).
  An admin without a teacher record who uploads from a room adds to the library, unassigned
  (docs/81 §7). The roles screens (web and the admin phone app) list both.
- Staff web «مكتبة الحلقات» under admin: list, upload, assign (all teachers or chosen ones),
  enable switch, retry a failed book. The admin phone app lists books and toggles them.
- Disabling hides a book from every picker; nothing is deleted, and old reports keep its title.

## PDF to pages (server only)
- Upload: a new private bucket `lesson-books` (docs/45; its cap and type list in
  `store/bucket-rules.ts`, `application/pdf` only); the API signs a PUT to
  `<id>/<version>/source.pdf`. `books_max_mb` (default and ceiling 50) and `books_max_pages`
  (default 400) are settings. ayat-pdf takes a book once (`/book-open?v=<version>`: written to its
  /tmp as it arrives and checked against the version), then renders each page from that file
  (`/book-at?page=n&v=<version>`); its limits (256 MB, /tmp 96 MB) come from
  book-render-bench.yml. A phone sends at most 15 MB (no file-system module in its builds). On «uploaded» the API reads the first bytes
  (`%PDF-`), never trusting the name or the client's type, then queues the job.
- Job `books.render` (pg-boss, singleton key `book:<id>:<version>`, so a repeat does nothing new):
  `pdfinfo` for the page count, then `pdftoppm -jpeg -jpegopt quality=80 -scale-to-x 1280
  -scale-to-y -1` one page at a time (poppler-utils is already in the API image), thumbnails at
  320 px, and `manifest.json` with each page's width and height. A locked or broken file ends
  `failed` with «الملف محمي أو تالف»; retry re-queues the same key.
- Pages are private. `GET /lessons/:id/books/:bookId/pages?from&to` (at most 5 pages) returns URLs
  signed for 10 minutes to the lesson's teacher and the lesson's student and guardian, and only for
  a book that teacher may open. An internal meeting has the same calls under `/meetings/:id/books`
  (docs/82 §3). A page key holds the version, so a page never changes: the files
  host sends `Cache-Control: private, max-age=31536000, immutable` for the `lesson-books` bucket
  (deploy/staging/lb/Caddyfile), and clients cache pages by `bookId:version:page`.

## In the room (extends docs/73)
- Books show in lessons held in our classroom and in internal meetings, for whoever leads the room;
  never in a Google Meet lesson. Who sees which book in a meeting is the table of docs/82 §3.
- One button beside «الكتب» hides the shared page for everyone and shows it again (docs/82 §4); on the
  web a slide marks each word it crosses (docs/82 §5).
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
- `lesson_page_marks`: id (the mark's uuid), lesson_id, student_id, book_id, book_version, page,
  x, y, kind, note, by, at UTC; keyed by (lesson_id, student_id, id) like the mushaf's word marks,
  so in a group lesson a ring may go to each student's report, a repeated batch saves once and a
  ring saved again keeps its newest kind and note. RLS.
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

## Phase 2: typed public domain books
- Only classics whose authors died centuries ago, and only their verses (the matn): never a modern
  edition's notes, explanations or layout. First two, in `docs/books/`: «تحفة الأطفال والغلمان في
  تجويد القرآن» (al-Jamzuri, 61 verses) and «المقدمة الجزرية» (Ibn al-Jazari, 109 verses in the
  count and order of the Dar al-Mughni edition). Each reading is the majority of six public copies,
  listed in `source_urls`. Retyping Nour Al-Bayan is dropped: it stays a PDF.
- File shape: `{ title, author, died_hijri, source_urls[], chapters: [{ title, verses: [{ n, sadr,
  ajuz }] }] }`. A verse (bayt) is two halves, sadr and ajuz, with full tashkeel, NFC, no tatweel;
  chapters are the headings («باب …»). The text is public domain, so it lives in the repo as data;
  a migration seeds each book into the DB, and a unit test proves the migration matches the file.
- A typed book is a `lesson_books` row with `kind = 'text'`: no file, bucket or render job. It
  reuses PR A's audience, `lesson_book_teachers`, enable switch, «الكتب» sheet, LiveKit topic
  `book`, `classroom_books_enabled` and the marks → report flow. `version` is the sha256 of the
  book's text, so a proofreading fix is a new version and old versions stay.
- Pages: at most N verses each, headings inline, a heading never last on a page (some chapters
  are one verse long); numbering comes from the version, so teacher and student agree. `open`,
  `goto` and `sync` are unchanged.
- A mark targets a word, and optionally one letter in it, by a stable locator instead of x/y:
  book, version, verse `n`, half (0 sadr, 1 ajuz), word index, letter index. Indices start at 0;
  the letter index counts base letters, never tashkeel. Message `mark {id, p, n, h, w, l?, k}`
  stays ≤ 200 bytes; `k` is docs/73's `markKind`.
- Report line: «تحفة الأطفال، البيت 12، العجز: كَرِّرَنَّهْ — خطأ». The word is read from the mark's
  own version, so a later fix never moves an old mark.
- Academy style, tokens only (`packages/catalog/src/theme`): verses in the mushaf font of docs/73
  (Amiri Quran, family `AB Mushaf`), headings, verse numbers and UI in the theme's UI font. Wide
  screens put the two halves side by side, sadr at the start; phones stack them, ajuz indented.
  Verse numbers before each verse, chapter headings as sections, verse text always RTL inside a
  UI that follows the profile's direction (start/end), dark mode from tokens, every word a 44 px
  target (`shape.control.touch`); on a phone the letter choice opens the word large in a sheet.
- Every book ends with a source and credit line («المصدر: …») from `source_urls`, in ar.json.
- Proofreading: a book is seeded with its switch OFF. A teacher reads it in the app; fixes land as
  a new file version and migration; the admin turns it on only after that check.
- Tests: zod schema for the book files (verse counts, contiguous `n`, NFC, no tatweel), the
  migration matches the file, page split, locator round trip (letter index skips tashkeel), marks
  reducer and report line from an old version; Stryker on locator and page split. API and RLS as
  PR A for `kind = 'text'`. e2e: the teacher opens «تحفة الأطفال», the student follows, a word mark
  and a letter mark show live and reach the report. jest-expo for the phone view. Design review
  with the three skills.
- Order: PR C (db, api, web) after PR A merges; PR D (both phone apps, OTA only, no native
  package) after PR B.
- Left to the builder: N verses per page; text storage (jsonb per version or one row per verse);
  the locator columns on `lesson_page_marks` (nullable x/y plus verse, half, word, letter, with a
  check that one of the two is set); PR C's migration stamp range; colouring one letter without
  breaking Arabic joining (web spans, RN nested `Text`; check Chrome, Safari, Android, iOS);
  extending docs/73's font-coverage test (`tools/mushaf/src/checks`) to every code point in
  `docs/books/`.

## Order
1. This doc merged. 2. Routine: PR A, then PR B. 3. The academy uploads its Nour Al-Bayan PDF; a
   staged lesson with the test teacher and test student on two devices. 4. Switch ON.
5. Phase 2: PR C after PR A merges, PR D after PR B; each typed book is switched on only after a
   teacher proofreads it.

## Defaults the owner can change
- Every teacher may upload their own PDFs; the admin can take `books.upload_own` away from the role.
- 50 MB (15 MB from a phone) and 400 pages per PDF; pages as 1280 px JPEG.

# 73 · Shared Quran page in the live lesson

Owner ask of 2026-12-17: the teacher shares a Quran page in the lesson like a screen share, marks
words, and the marks reach the lesson report; test the feature and its performance.
Canvas: https://claude.ai/artifact/E6zoEsDpMjKUbcrXb8wYbA

Migration stamps `20261219000100–199`. Branch `feat/shared-mushaf`: PR A (text, web, sync,
saving, report, CI LiveKit job), then PR B (both phone apps).

## Scope now
- Web (staff-web teacher, family-web student and guest link) and phone (family-mobile student, guardian watch-only; staff-mobile teacher, finger marking). iPad pencil later.
- Only in lessons held in our classroom (LiveKit). Google Meet lessons are unchanged and show no share button.
- Behind an admin switch `classroom_mushaf_enabled`, default OFF until a teacher proofreads sample pages.

## Quran text (must be exact)
- Text and font from one source when possible (KFGQPC Hafs text with its Uthmanic Hafs font, or
  Tanzil Uthmani with a font proven to render it). Both licences must allow redistribution in a
  public repo, including woff2 conversion; written in the PR, with the required credit shown.
- Madani page mapping from quran-meta (already used by reports). 604 pages; a page shows the same verses as the printed page, as flowing justified text. Exact 15-line layout later if teachers ask.
- Words get fixed keys `surah:ayah:word`, numbered as in the word dataset a later 15-line layout
  would use, so saved marks never break; pause marks stay attached to their word.
- Generated once by a script into hashed static JSON per page, served from the web hosts and fetched and cached on web and phone (never inside the app bundle or OTA). Only the schema, key helpers and page index live in `@ab/shared`.
- First step: render hard pages with that text and font and compare them with the printed page; commit the source file and its checksum.

## Live sync (same pattern as the classroom board)
- LiveKit topic `mushaf`: open, goto, follow, mark, unmark, point, plus sync-request and sync for late joiners. zod schemas in `@ab/shared`.
- One zustand store in client-core; a room port with a web and a native adapter.
- The teacher leads (classroom.host). Each receiver checks who sent a message from the LiveKit identity, never from the message itself. The student may point or mark only when the teacher allows it. The guardian only watches.

## Saving and the report
- «أضيفي العلامات إلى تقرير الحلقة» → POST /lessons/:id/word-marks: one batch, idempotency key, lesson teacher only.
- Table `lesson_word_marks` (lesson, student, word, kind, by, at UTC): RLS, index on lesson_id, unique (lesson, student, word, kind).
- Event `lesson.word_marks.saved` → the report form pre-fills the marked words; the teacher can remove any; the PDF lists them by surah and verse.

## Feature tests
- Unit: text checks (6236 verses, 604 pages, 114 surahs, the text hash matches Tanzil's file, word keys stable), store reducers, sync merge, permissions. Stryker on the store and the marks service.
- API and RLS: lesson teacher allowed; student only when allowed; another family 403; repeated batch saved once.
- e2e: teacher shares, student and guardian follow; mark seen live; pointing allowed and refused; late joiner catches up; marks reach the report and the PDF; a Meet lesson shows no button. jest-expo for the phone views. Design review with the three skills.

## Performance tests (new CI job running `livekit-server --dev`; the live classroom e2e exists but is skipped in CI today)
- Mark or point from teacher to student: p95 ≤ 250 ms. Page turn rendered on the student: p95 ≤ 300 ms (next and previous pages prefetched).
- First page cold on throttled 4G ≤ 1 s. Page render ≤ 50 ms. A mark re-renders only its word (render count test).
- Burst of 30 marks per second with none lost. Late joiner with 200 marks synced ≤ 1 s. Message ≤ 200 bytes.
- Web main bundle grows ≤ 5 KB gz. Each page file ≤ 8 KB gz, cached after the first open. Font ≤ 200 KB, cached as immutable.
- Phone: page parse and layout ≤ 30 ms in a jest benchmark; only the current page ± 1 kept in memory.
- Any budget missed fails the job.

## Order
1. docs/73 spec PR, merged. 2. Routine: PR A (text, web, sync, saving, report, CI LiveKit job), then PR B (both phone apps; they already have an in-app room, but no shared data channel yet).
3. I review and merge after the docs/71 and docs/72 PRs. 4. Real check after merge: a staged lesson with the test teacher and test student on the real classroom, two devices, measured. 5. The switch stays OFF until a teacher proofreads.

## Notes for the build
- CI: a new workflow `.github/workflows/classroom-live.yml` runs `livekit-server --dev` in docker,
  gives the API its dev key and secret, and runs the classroom live specs that are skipped today
  (`e2e/tests/teaching/classroom-live*.spec.ts`) plus the new mushaf and performance specs. It runs
  on PRs that touch the classroom or the mushaf and nightly; results go to an artifact
  `mushaf-perf.json`. These numbers measure the app, not the network: the real check is the staged
  lesson after merge.
- A guardian's token cannot publish data; a receiver drops any message whose LiveKit identity may
  not send it.
- `feat/lesson-flow` (docs/72 Part 7) adds room started and ended events and edits the lesson
  screens: merge that branch, or develop once it has merged, before touching those files. Never
  rebase.

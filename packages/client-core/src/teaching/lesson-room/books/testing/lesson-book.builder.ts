import type { BookPages, LessonBook, LessonRoomBook } from '@ab/shared';
import { BOOK_ID, VERSION } from './book-state.builder';

export const LESSON_ID = 'e1000000-0000-4000-8000-000000000001';
export const STUDENT_ID = '51000000-0000-4000-8000-000000000001';

/** A book the lesson's teacher may open, as GET /lessons/:id/books lists it. */
export const aRoomBook = (patch: Partial<LessonRoomBook> = {}): LessonRoomBook => ({
  id: BOOK_ID,
  title: 'نور البيان',
  version: VERSION,
  page_count: 12,
  created_at: '2026-12-01T10:00:00.000Z',
  ...patch,
});

/** The pages answer for one page of a `count`-page book. */
export const aBookPagesAnswer = (at: { page: number; count: number }): BookPages => ({
  book_id: BOOK_ID,
  version: VERSION,
  page_count: at.count,
  pages: [
    {
      page: at.page,
      url: `https://files.example.test/lesson-books/${at.page}.jpg?sig=1`,
      thumb_url: `https://files.example.test/lesson-books/${at.page}.thumb.jpg?sig=1`,
      w: 1280,
      h: 1810,
    },
  ],
  expires_at: '2026-12-17T10:10:00.000Z',
});

/** A library row as the upload calls answer it. */
export const aLessonBook = (patch: Partial<LessonBook> = {}): LessonBook => ({
  id: BOOK_ID,
  title: 'نور البيان',
  kind: 'pdf',
  status: 'processing',
  failure_reason: null,
  page_count: null,
  version: VERSION,
  audience: 'owner',
  owner_teacher_id: 'c1000000-0000-4000-8000-000000000001',
  teacher_ids: [],
  enabled: true,
  created_at: '2026-12-17T10:00:00.000Z',
  updated_at: '2026-12-17T10:00:00.000Z',
  ...patch,
});

/** A small file as the browser's picker hands it over (never a real book's page). */
export const aPdf = (name = 'نور البيان.pdf'): File =>
  new File([new TextEncoder().encode('%PDF-1.4 test')], name, { type: 'application/pdf' });

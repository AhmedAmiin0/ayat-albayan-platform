// Test fixtures for a lesson's marked book pages (test-only). Example data only.
import type { LessonBookPage, LessonBookPages } from '@ab/shared';

const uuid = (n: number): string => `c0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

/** A book's page 14 at 1000 × 2000: a mistake ring, a note ring and a pink band. */
export const markedBookPage = (over: Partial<LessonBookPage> = {}): LessonBookPage => ({
  book_id: 'b0000000-0000-4000-8000-000000000001',
  title: 'نور البيان',
  page: 14,
  version: 'a'.repeat(64),
  url: 'https://files.example/books/14.jpg',
  w: 1000,
  h: 2000,
  marks: [
    { id: uuid(1), kind: 'mistake', x: 0.5, y: 0.25, note: null },
    { id: uuid(2), kind: 'note', x: 0.2, y: 0.75, note: 'مدّ الألف' },
    { id: uuid(3), kind: 'highlight', x: 0.1, y: 0.4, w: 0.6, h: 0.05, color: 'pink' },
  ],
  ...over,
});

export const lessonBookPages = (pages: LessonBookPage[] = [markedBookPage()]): LessonBookPages => ({
  pages,
  expires_at: '2026-12-18T10:10:00.000Z',
});

/** The line the view lists under the fixture page. */
export const MARKED_LINE = 'نور البيان، صفحة 14: خطأ 1، تظليل 1، ملاحظة: مدّ الألف';

import type { LessonBookPage, LessonBookPages, StoredPageMark } from '@ab/shared';

const uuid = (n: number): string => `c0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const MARKS: StoredPageMark[] = [
  { id: uuid(1), kind: 'mistake', x: 0.5, y: 0.25, note: null },
  { id: uuid(2), kind: 'tajweed', x: 0.3, y: 0.5, note: null },
  { id: uuid(3), kind: 'note', x: 0.2, y: 0.75, note: 'مدّ الألف' },
  { id: uuid(4), kind: 'highlight', x: 0.1, y: 0.4, w: 0.6, h: 0.05, color: 'pink' },
];

/** A book's page 14 at 1000 × 2000 with one ring of each kind and a pink band. */
export function aBookPage(base: Partial<LessonBookPage> = {}) {
  const page: LessonBookPage = {
    book_id: 'b0000000-0000-4000-8000-000000000001',
    title: 'نور البيان',
    page: 14,
    version: 'a'.repeat(64),
    url: 'https://files.example/books/14.jpg',
    w: 1000,
    h: 2000,
    marks: MARKS,
    ...base,
  };
  return {
    with: (over: Partial<LessonBookPage>) => aBookPage({ ...page, ...over }),
    build: (): LessonBookPage => page,
  };
}

/** The GET /lessons/:id/book-pages answer around the given pages. */
export const bookPagesOf = (pages: LessonBookPage[]): LessonBookPages => ({
  pages,
  expires_at: '2026-12-18T10:10:00.000Z',
});

/** The line listed under the default page. */
export const MARKED_LINE = 'نور البيان، صفحة 14: خطأ 1، تجويد 1، تظليل 1، ملاحظة: مدّ الألف';

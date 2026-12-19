import type { BookRow } from '@/modules/teaching/student-recordings/lesson-books/store';

export const BOOK_ID = 'b0000000-0000-4000-8000-000000000001';
export const VERSION = 'a'.repeat(64);
export const OWNER_TEACHER = '7e000000-0000-4000-8000-0000000000aa';

const BASE: BookRow = {
  id: BOOK_ID,
  title: 'نور البيان',
  kind: 'pdf',
  status: 'processing',
  failure_reason: null,
  page_count: null,
  version: VERSION,
  audience: 'chosen',
  owner_teacher_id: null,
  enabled: true,
  created_at: '2026-12-20T08:00:00+00:00',
  updated_at: '2026-12-20T08:00:00+00:00',
  source_path: `${BOOK_ID}/${VERSION}/source.pdf`,
  files_path: null,
  lesson_book_teachers: [],
};

interface BookBuilder {
  ready: (pages?: number) => BookBuilder;
  failed: (reason: string) => BookBuilder;
  disabled: () => BookBuilder;
  ownedBy: (teacherId?: string) => BookBuilder;
  forAll: () => BookBuilder;
  chosen: (...teacherIds: string[]) => BookBuilder;
  with: (over: Partial<BookRow>) => BookBuilder;
  build: () => BookRow;
}

/** A lesson_books row: `aBook().ready(3).chosen(teacher).build()`. */
export function aBook(row: BookRow = BASE): BookBuilder {
  const next = (over: Partial<BookRow>) => aBook({ ...row, ...over });
  return {
    ready: (pages = 3) =>
      next({ status: 'ready', page_count: pages, files_path: `${row.id}/${VERSION}` }),
    failed: (reason) => next({ status: 'failed', failure_reason: reason }),
    disabled: () => next({ enabled: false }),
    ownedBy: (teacherId = OWNER_TEACHER) =>
      next({ audience: 'owner', owner_teacher_id: teacherId }),
    forAll: () => next({ audience: 'all_teachers', lesson_book_teachers: [] }),
    chosen: (...ids) =>
      next({ audience: 'chosen', lesson_book_teachers: ids.map((teacher_id) => ({ teacher_id })) }),
    with: next,
    build: () => row,
  };
}

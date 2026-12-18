import type { LessonBook } from '../schedule/books';

// Library rows as GET /books answers them (docs/74 «Library»), for the web and phone tests.

const STAMP = '2026-12-17T09:00:00.000Z';
const VERSION = 'a'.repeat(64);

const base = (): LessonBook => ({
  id: 'b1000000-0000-4000-8000-000000000001',
  title: 'كتاب تجريبي',
  kind: 'pdf',
  status: 'processing',
  failure_reason: null,
  page_count: null,
  version: VERSION,
  audience: 'all_teachers',
  owner_teacher_id: null,
  teacher_ids: [],
  enabled: true,
  created_at: STAMP,
  updated_at: STAMP,
});

/** A library book: processing for every teacher until a step says otherwise. */
export function aLibraryBook(start: Partial<LessonBook> = {}) {
  let row: LessonBook = { ...base(), ...start };
  const step = (patch: Partial<LessonBook>) => {
    row = { ...row, ...patch };
    return builder;
  };
  const builder = {
    ready: (pages = 3) => step({ status: 'ready', page_count: pages }),
    failed: (reason: string) => step({ status: 'failed', failure_reason: reason }),
    disabled: () => step({ enabled: false }),
    chosen: (teacherIds: string[]) => step({ audience: 'chosen', teacher_ids: teacherIds }),
    ownedBy: (teacherId: string) => step({ audience: 'owner', owner_teacher_id: teacherId }),
    build: (): LessonBook => ({ ...row }),
  };
  return builder;
}

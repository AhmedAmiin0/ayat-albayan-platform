// Test fixtures and HTTP harness for the page marks routes (test-only, excluded from the build by
// *.fakes.ts).
import type { PageMarkInput } from '@ab/shared';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { bootWith } from '@/common/auth/auth.fakes';
import type { AuthUser } from '@/common/auth/verify-token';
import { featureRoot } from '@/common/infra/test-root';
import { TeachersRepo } from '@/modules/people/teachers';
import { BookTextsRepo } from '@/modules/teaching/student-recordings/lesson-books/store';
import { aTypedBook } from '@/modules/teaching/student-recordings/lesson-books/testing';
import { PageMarksModule } from './page-marks.module';
import { PageMarksRepo } from './page-marks.repo';
import type { PageMarksLesson } from './page-marks.types';

export const LESSON_ID = 'e1000000-0000-4000-8000-000000000002';
export const STUDENT = '51000000-0000-4000-8000-000000000002';
export const OTHER_STUDENT = '51000000-0000-4000-8000-000000000008';
export const TEACHER_ID = '7e000000-0000-4000-8000-000000000002';
export const KEY = 'ab000000-0000-4000-8000-000000000002';
export const BOOK = 'b0000000-0000-4000-8000-000000000001';
export const OTHER_BOOK = 'b0000000-0000-4000-8000-000000000002';
const VERSION = 'a'.repeat(64);
export const LESSON: PageMarksLesson = { teacher_id: TEACHER_ID, student_ids: [STUDENT] };

export const TEACHER_LOGIN = 'pm-teacher';
const login = (id: string, role: AuthUser['role']): AuthUser => ({ id, email: null, role });
const USERS = {
  teacher: login(TEACHER_LOGIN, 'teacher'),
  otherTeacher: login('pm-other', 'teacher'),
  admin: login('pm-admin', 'admin'),
  guardian: login('pm-guardian', 'guardian'),
};
type Who = keyof typeof USERS;
interface Request {
  method: 'GET' | 'POST';
  who: Who;
  body?: object;
}

type RingInput = Extract<PageMarkInput, { x: number; kind: 'mistake' | 'tajweed' | 'note' }>;
type WordInput = Extract<PageMarkInput, { verse: number }>;

/** One ring on page 14 of BOOK; `n` varies its uuid. */
export const pageMark = (n = 1, over: Partial<RingInput> = {}): PageMarkInput => ({
  id: `c0000000-0000-4000-8000-00000000000${n}`,
  book_id: BOOK,
  book_version: VERSION,
  page: 14,
  x: 0.25,
  y: 0.5,
  kind: 'mistake',
  ...over,
});

/** One word mark on verse 1's first word of BOOK as a typed book; `n` varies its uuid. */
export const wordMark = (n = 1, over: Partial<WordInput> = {}): WordInput => ({
  id: `c2000000-0000-4000-8000-00000000000${n}`,
  book_id: BOOK,
  book_version: VERSION,
  page: 1,
  kind: 'mistake',
  verse: 1,
  half: 0,
  word: 0,
  ...over,
});

/** One yellow band on page 14 of BOOK; `n` varies its uuid. */
export const pageBand = (n = 1): PageMarkInput => ({
  id: `c1000000-0000-4000-8000-00000000000${n}`,
  book_id: BOOK,
  book_version: VERSION,
  page: 14,
  x: 0.1,
  y: 0.2,
  kind: 'highlight',
  w: 0.5,
  h: 0.04,
  color: 'yellow',
});

export const pageMarksBody = (over: object = {}) => ({
  idempotency_key: KEY,
  student_id: STUDENT,
  marks: [pageMark()],
  ...over,
});

const STORED = {
  student_id: STUDENT,
  book_id: BOOK,
  page: 14,
  kind: 'note',
  note: 'مد',
  lesson_books: { title: 'نور البيان' },
};

export const LISTED = {
  student_id: STUDENT,
  book_id: BOOK,
  book_title: 'نور البيان',
  page: 14,
  kind: 'note' as const,
  note: 'مد',
};

function fakes() {
  const repo = {
    lessonOf: vi.fn(async (): Promise<PageMarksLesson | null> => LESSON),
    openBooks: vi.fn(async (): Promise<string[]> => [BOOK]),
    save: vi.fn(async () => ({ saved: 1, replayed: false })),
    list: vi.fn(async (): Promise<unknown[]> => [STORED]),
  };
  const texts = {
    texts: vi.fn(async () => new Map([[`${BOOK}:${VERSION}`, aTypedBook()]])),
  };
  const ids: Record<string, string> = { [TEACHER_LOGIN]: TEACHER_ID, 'pm-other': 'another' };
  const teachers = { idByProfile: vi.fn(async (id: string) => ids[id] ?? null) };
  return { repo, teachers, texts };
}

export async function pageMarksApp() {
  const f = fakes();
  const builder = Test.createTestingModule({ imports: [featureRoot(PageMarksModule)] })
    .overrideProvider(TeachersRepo)
    .useValue(f.teachers)
    .overrideProvider(PageMarksRepo)
    .useValue(f.repo)
    .overrideProvider(BookTextsRepo)
    .useValue(f.texts);
  const app = await bootWith(builder, USERS);
  const url = `/lessons/${LESSON_ID}/page-marks`;
  const call = ({ method, who, body }: Request) => {
    const headers = { authorization: `Bearer ${who}` };
    return app.inject(body ? { method, url, headers, payload: body } : { method, url, headers });
  };
  return { app, call, ...f };
}

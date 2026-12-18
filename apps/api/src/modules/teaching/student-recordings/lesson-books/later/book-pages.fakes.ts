// Fixtures and HTTP harness of GET /lessons/:id/book-pages (test-only, excluded by *.fakes.ts).
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { bootWith } from '@/common/auth/auth.fakes';
import type { AuthUser } from '@/common/auth/verify-token';
import { featureRoot } from '@/common/infra/test-root';
import { StorageService } from '@/common/storage/storage.service';
import { TeachersRepo } from '@/modules/people/teachers';
import { ClassroomRepo } from '@/modules/teaching/classroom';
import { BookPagesModule } from './book-pages.module';
import { BookPagesRepo } from './book-pages.repo';
import type { MarkedPageRow } from './book-pages.schemas';

export const LESSON_ID = 'e1000000-0000-4000-8000-000000000003';
export const STUDENT = '51000000-0000-4000-8000-000000000003';
export const BOOK = 'b0000000-0000-4000-8000-000000000003';
export const VERSION = 'd'.repeat(64);
const TEACHER_ID = '7e000000-0000-4000-8000-000000000003';
const LESSON = { id: LESSON_ID, teacher_id: TEACHER_ID };

const login = (id: string, role: AuthUser['role']): AuthUser => ({ id, email: null, role });
const USERS = {
  teacher: login('bp-teacher', 'teacher'),
  otherTeacher: login('bp-other', 'teacher'),
  admin: login('bp-admin', 'admin'),
  guardian: login('bp-guardian', 'guardian'),
  otherGuardian: login('bp-other-guardian', 'guardian'),
};
type Who = keyof typeof USERS;

/** A stored mark of BOOK on `page`: a ring, or a band with `kind: 'highlight'`. */
export const markedRow = (page: number, over: Partial<MarkedPageRow> = {}): MarkedPageRow => ({
  id: `c2000000-0000-4000-8000-00000000${String(page).padStart(4, '0')}`,
  book_id: BOOK,
  book_version: VERSION,
  page,
  kind: 'mistake',
  x: 0.5,
  y: 0.5,
  w: null,
  h: null,
  color: null,
  note: null,
  lesson_books: {
    title: 'نور البيان',
    version: VERSION,
    status: 'ready',
    page_count: 20,
    files_path: `${BOOK}/${VERSION}`,
  },
  ...over,
});

const pages = Array.from({ length: 20 }, () => ({ w: 1280, h: 1800 }));
const manifest = { v: 1, version: VERSION, pages };

function fakes() {
  const classroom = { lesson: vi.fn(async (): Promise<typeof LESSON | null> => LESSON) };
  const families: Record<string, string[]> = { 'bp-guardian': [STUDENT, 'another-child'] };
  const repo = {
    marked: vi.fn(async (): Promise<MarkedPageRow[]> => [markedRow(14)]),
    familyOf: vi.fn(async (id: string) => families[id] ?? []),
    studentsOf: vi.fn(async () => [STUDENT]),
  };
  const ids: Record<string, string> = { 'bp-teacher': TEACHER_ID, 'bp-other': 'another' };
  const teachers = { idByProfile: vi.fn(async (id: string) => ids[id] ?? null) };
  const storage = {
    download: vi.fn(async () => new TextEncoder().encode(JSON.stringify(manifest))),
    signedDownloads: vi.fn(
      async (input: { paths: readonly string[] }) =>
        new Map(input.paths.map((p) => [p, `https://files.test/${p}?sig`])),
    ),
  };
  return { classroom, repo, teachers, storage };
}

export async function bookPagesApp() {
  const f = fakes();
  const builder = Test.createTestingModule({ imports: [featureRoot(BookPagesModule)] })
    .overrideProvider(ClassroomRepo)
    .useValue(f.classroom)
    .overrideProvider(BookPagesRepo)
    .useValue(f.repo)
    .overrideProvider(TeachersRepo)
    .useValue(f.teachers)
    .overrideProvider(StorageService)
    .useValue(f.storage);
  const app = await bootWith(builder, USERS);
  const url = `/lessons/${LESSON_ID}/book-pages`;
  const get = (who: Who) =>
    app.inject({ method: 'GET', url, headers: { authorization: `Bearer ${who}` } });
  return { app, get, ...f };
}

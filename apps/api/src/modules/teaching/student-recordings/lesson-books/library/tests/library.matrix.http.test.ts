import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { libraryApp } from '@/modules/teaching/student-recordings/lesson-books/library/library.fakes';
import {
  aBook,
  BOOK_ID,
  type BookWho,
  VERSION,
} from '@/modules/teaching/student-recordings/lesson-books/testing';
import type { BookMethod } from '@/modules/teaching/student-recordings/lesson-books/testing/book-boot.fakes';

type App = Awaited<ReturnType<typeof libraryApp>>;
const TEACHER = '7e000000-0000-4000-8000-000000000001';
const upload = { title: 'نور البيان', version: VERSION, size: 1000 };

/** Every library route with a body that passes its schema. */
const ROUTES = {
  list: { method: 'GET', url: '/books' },
  uploadUrl: { method: 'POST', url: '/books/upload-url', body: upload },
  ownUploadUrl: { method: 'POST', url: '/books/own/upload-url', body: upload },
  uploaded: { method: 'POST', url: `/books/${BOOK_ID}/uploaded` },
  assign: {
    method: 'PUT',
    url: `/books/${BOOK_ID}/teachers`,
    body: { audience: 'chosen', teacher_ids: [TEACHER] },
  },
  patch: { method: 'PATCH', url: `/books/${BOOK_ID}`, body: { enabled: false } },
  retry: { method: 'POST', url: `/books/${BOOK_ID}/retry` },
} satisfies Record<string, { method: BookMethod; url: string; body?: object }>;

// docs/74: books.manage (seeded to the admin, grantable to a teacher) is the library; every
// teacher holds books.upload_own (docs/78) and uploads its own books, and an admin with no teacher
// record adds a library book from the room (docs/81 §7); a guardian and an assistant nothing.
type RouteName = keyof typeof ROUTES;
const refused = (): Record<RouteName, number> => ({
  list: 403,
  uploadUrl: 403,
  ownUploadUrl: 403,
  uploaded: 403,
  assign: 403,
  patch: 403,
  retry: 403,
});
const library = { ...refused(), list: 200, uploadUrl: 200, uploaded: 200 };
const manager = { ...library, ownUploadUrl: 200, assign: 200, patch: 200, retry: 200 };
const ownUploads = { ...refused(), ownUploadUrl: 200 };
const MATRIX: Record<BookWho, Record<RouteName, number>> = {
  admin: manager,
  librarian: manager,
  uploader: ownUploads,
  teacher: ownUploads,
  guardian: refused(),
  assistant: refused(),
};
const WHO: BookWho[] = ['admin', 'librarian', 'uploader', 'teacher', 'guardian', 'assistant'];

describe('the library permission matrix (docs/74)', () => {
  let t: App;
  beforeAll(async () => {
    t = await libraryApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    t.repo.byId.mockResolvedValue(aBook().failed('x').build());
  });

  it.each(WHO)('%s', async (who) => {
    const got: Record<string, number> = {};
    for (const [name, route] of Object.entries(ROUTES)) {
      got[name] = (await t.call({ ...route, who })).statusCode;
    }
    expect(got).toEqual(MATRIX[who]);
  });

  it('no token is 401 on every route', async () => {
    for (const route of Object.values(ROUTES)) {
      expect((await t.call(route)).statusCode).toBe(401);
    }
  });
});

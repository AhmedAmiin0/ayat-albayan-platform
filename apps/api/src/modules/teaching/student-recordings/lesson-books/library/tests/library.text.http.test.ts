import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { libraryApp } from '@/modules/teaching/student-recordings/lesson-books/library/library.fakes';
import {
  aBook,
  aTypedBook,
  TYPED_ID,
  typedRow,
  VERSION,
} from '@/modules/teaching/student-recordings/lesson-books/testing';

type App = Awaited<ReturnType<typeof libraryApp>>;
const url = `/books/${TYPED_ID}/text`;

// docs/74 Phase 2: a typed book is seeded switched off; the admin reads it in the library before
// turning it on, so the library's read ignores the switch.
describe('GET /books/:id/text (books.manage)', () => {
  let t: App;
  beforeAll(async () => {
    t = await libraryApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => vi.clearAllMocks());

  it('gives the admin and a librarian a disabled typed book at its current version', async () => {
    for (const who of ['admin', 'librarian'] as const) {
      t.repo.byId.mockResolvedValueOnce(typedRow({ enabled: false }));
      const res = await t.call({ method: 'GET', url, who });
      expect([res.statusCode, res.json()]).toEqual([
        200,
        { book_id: TYPED_ID, version: VERSION, book: aTypedBook() },
      ]);
    }
    expect(t.texts.text).toHaveBeenCalledWith(TYPED_ID, VERSION);
  });

  it('a teacher without books.manage and a guardian are 403', async () => {
    for (const who of ['teacher', 'uploader', 'guardian'] as const) {
      expect((await t.call({ method: 'GET', url, who })).statusCode).toBe(403);
    }
  });

  it('a PDF book has no text (409 book_not_typed); an unknown book is 404', async () => {
    t.repo.byId.mockResolvedValueOnce(aBook().ready().build());
    const pdf = await t.call({ method: 'GET', url, who: 'admin' });
    expect([pdf.statusCode, pdf.json().code]).toEqual([409, 'book_not_typed']);
    t.repo.byId.mockResolvedValueOnce(null);
    expect((await t.call({ method: 'GET', url, who: 'admin' })).statusCode).toBe(404);
  });

  it('a typed book whose text row is missing is 404 book_text_not_found', async () => {
    t.repo.byId.mockResolvedValueOnce(typedRow());
    t.texts.text.mockResolvedValueOnce(null);
    const res = await t.call({ method: 'GET', url, who: 'admin' });
    expect([res.statusCode, res.json().code]).toEqual([404, 'book_text_not_found']);
  });
});

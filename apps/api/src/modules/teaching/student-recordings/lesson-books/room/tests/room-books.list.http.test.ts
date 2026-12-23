import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  LESSON_ID,
  roomApp,
} from '@/modules/teaching/student-recordings/lesson-books/room/room.fakes';
import {
  BOOK_ID,
  LESSON_TEACHER,
  VERSION,
} from '@/modules/teaching/student-recordings/lesson-books/testing';

type App = Awaited<ReturnType<typeof roomApp>>;
const url = `/lessons/${LESSON_ID}/books`;
const BOOK = {
  id: BOOK_ID,
  title: 'نور البيان',
  kind: 'pdf' as const,
  version: VERSION,
  page_count: 3,
  created_at: '2026-12-20T08:00:00+00:00',
};

// docs/74 «In the room»: the lesson's teacher sees the books open to them (assigned, own and
// all-teacher books, ready and enabled: lesson_room_books applies may_open_book); nobody else.
describe('GET /lessons/:id/books', () => {
  let t: App;
  beforeAll(async () => {
    t = await roomApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => vi.clearAllMocks());

  it("the lesson's teacher gets the books open to them, as the shared rule lists them", async () => {
    t.books.roomBooks.mockResolvedValueOnce({ books: [BOOK] });
    const res = await t.call({ method: 'GET', url, who: 'teacher' });
    expect([res.statusCode, res.json()]).toEqual([200, { books: [BOOK], own_pending: [] }]);
    expect(t.books.roomBooks).toHaveBeenCalledWith(LESSON_TEACHER, ['pdf']);
  });

  it('only a client that asks with typed=1 gets typed books (docs/74 Phase 2)', async () => {
    const typed = { ...BOOK, kind: 'text' as const };
    t.books.roomBooks.mockResolvedValueOnce({ books: [typed] });
    const res = await t.call({ method: 'GET', url: `${url}?typed=1`, who: 'teacher' });
    expect([res.statusCode, res.json()]).toEqual([200, { books: [typed], own_pending: [] }]);
    expect(t.books.roomBooks).toHaveBeenCalledWith(LESSON_TEACHER, ['pdf', 'text']);
    const bad = await t.call({ method: 'GET', url: `${url}?typed=yes`, who: 'teacher' });
    expect(bad.statusCode).toBe(400);
  });

  it('another teacher (with books of their own) and an admin are 403; nothing is read', async () => {
    for (const who of ['uploader', 'librarian', 'admin'] as const) {
      const res = await t.call({ method: 'GET', url, who });
      expect([who, res.statusCode, res.json().code]).toEqual([who, 403, 'not_lesson_teacher']);
    }
    expect(t.books.roomBooks).not.toHaveBeenCalled();
  });

  it('a guardian is 403 at the permission gate; an unknown lesson is 404', async () => {
    expect((await t.call({ method: 'GET', url, who: 'guardian' })).statusCode).toBe(403);
    t.classroom.lesson.mockResolvedValueOnce(null);
    expect((await t.call({ method: 'GET', url, who: 'teacher' })).statusCode).toBe(404);
  });
});

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  LESSON,
  LESSON_ID,
  OTHER_LESSON,
  roomApp,
  roomToken,
} from '@/modules/teaching/student-recordings/lesson-books/room/room.fakes';
import {
  aBook,
  aTypedBook,
  LESSON_TEACHER,
  TYPED_ID,
  typedRow,
  VERSION,
} from '@/modules/teaching/student-recordings/lesson-books/testing';

type App = Awaited<ReturnType<typeof roomApp>>;
const url = `/lessons/${LESSON_ID}/books/${TYPED_ID}/text`;
const ask = (token = roomToken()) => ({ room_token: token });

// docs/74 Phase 2: a typed book's text reaches the same callers as a PDF's pages: a participant
// of this lesson's room, while it is open, for a ready, enabled book the lesson's teacher may open.
describe('POST /lessons/:id/books/:bookId/text', () => {
  let t: App;
  beforeAll(async () => {
    t = await roomApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    t.books.byId.mockResolvedValue(typedRow({ enabled: true }));
  });

  it('gives the student and the guardian the text of the current version', async () => {
    for (const role of ['guest', 'guardian'] as const) {
      const res = await t.call({ method: 'POST', url, body: ask(roomToken(LESSON_ID, role)) });
      expect([res.statusCode, res.json()]).toEqual([
        200,
        { book_id: TYPED_ID, version: VERSION, book: aTypedBook() },
      ]);
    }
    expect(t.texts.text).toHaveBeenCalledWith(TYPED_ID, VERSION);
    expect(t.books.mayOpen).toHaveBeenCalledWith(TYPED_ID, LESSON_TEACHER);
  });

  it('refuses a disabled typed book, a PDF book and one the teacher may not open', async () => {
    t.books.byId.mockResolvedValueOnce(typedRow({ enabled: false }));
    t.books.byId.mockResolvedValueOnce(aBook().ready(3).build());
    for (let i = 0; i < 2; i += 1) {
      const res = await t.call({ method: 'POST', url, body: ask() });
      expect([res.statusCode, res.json().code]).toEqual([403, 'book_pages_refused']);
    }
    t.books.mayOpen.mockResolvedValueOnce(false);
    expect((await t.call({ method: 'POST', url, body: ask() })).statusCode).toBe(403);
    expect(t.texts.text).not.toHaveBeenCalled();
  });

  it("refuses another lesson's token and a lesson whose room is over", async () => {
    const other = await t.call({ method: 'POST', url, body: ask(roomToken(OTHER_LESSON)) });
    expect(other.statusCode).toBe(403);
    t.classroom.lesson.mockResolvedValueOnce({
      ...LESSON,
      room_ended_at: new Date().toISOString(),
    });
    expect((await t.call({ method: 'POST', url, body: ask() })).statusCode).toBe(403);
  });

  it('refuses when the version has no stored text', async () => {
    t.texts.text.mockResolvedValueOnce(null);
    expect((await t.call({ method: 'POST', url, body: ask() })).statusCode).toBe(403);
  });
});

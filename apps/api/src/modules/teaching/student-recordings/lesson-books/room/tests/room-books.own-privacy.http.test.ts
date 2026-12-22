import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  LESSON,
  OTHER_LESSON,
  roomApp,
  roomToken,
} from '@/modules/teaching/student-recordings/lesson-books/room/room.fakes';
import {
  aBook,
  BOOK_ID,
  LESSON_TEACHER,
  OWNER_TEACHER,
} from '@/modules/teaching/student-recordings/lesson-books/testing';

type App = Awaited<ReturnType<typeof roomApp>>;
const pagesOf = (lessonId: string) => `/lessons/${lessonId}/books/${BOOK_ID}/pages`;
const ask = (lessonId: string) => ({ room_token: roomToken(lessonId), from: 1, to: 1 });
/** may_open_book for an own book: only its uploader (the SQL rule, books-own-privacy spec). */
const ownerOnly = async (_book: string, teacher: string) => teacher === OWNER_TEACHER;

// A teacher's own upload is theirs alone: no other teacher, family or assistant lists, opens or
// reads its pages; the lesson's student follows it only in that teacher's lesson room.
describe("a teacher's own book stays theirs", () => {
  let t: App;
  beforeAll(async () => {
    t = await roomApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    t.books.byId.mockResolvedValue(aBook().ready(4).ownedBy().build());
    t.books.mayOpen.mockImplementation(ownerOnly);
  });

  it("the uploader's lesson room reads its pages: the student follows there", async () => {
    t.classroom.lesson.mockResolvedValue({ ...LESSON, teacher_id: OWNER_TEACHER });
    const res = await t.call({ method: 'POST', url: pagesOf(LESSON.id), body: ask(LESSON.id) });
    expect(res.statusCode).toBe(200);
    expect(t.books.mayOpen).toHaveBeenCalledWith(BOOK_ID, OWNER_TEACHER);
  });

  it("another teacher's lesson room is refused, whoever holds its token", async () => {
    const other = { ...LESSON, id: OTHER_LESSON, teacher_id: LESSON_TEACHER };
    t.classroom.lesson.mockResolvedValue(other);
    const res = await t.call({
      method: 'POST',
      url: pagesOf(OTHER_LESSON),
      body: ask(OTHER_LESSON),
    });
    expect([res.statusCode, res.json().code]).toEqual([403, 'book_pages_refused']);
    expect(t.storage.signedDownloads).not.toHaveBeenCalled();
  });

  it("the uploader's room token does not open the book in another lesson's room", async () => {
    const other = { ...LESSON, id: OTHER_LESSON, teacher_id: LESSON_TEACHER };
    t.classroom.lesson.mockResolvedValue(other);
    const res = await t.call({ method: 'POST', url: pagesOf(OTHER_LESSON), body: ask(LESSON.id) });
    expect(res.statusCode).toBe(403);
    expect(t.storage.signedDownloads).not.toHaveBeenCalled();
  });

  it("another teacher, a guardian and an assistant cannot list a lesson room's books", async () => {
    t.classroom.lesson.mockResolvedValue({ ...LESSON, teacher_id: OWNER_TEACHER });
    for (const who of ['teacher', 'guardian', 'assistant'] as const) {
      const res = await t.call({ method: 'GET', url: `/lessons/${LESSON.id}/books`, who });
      expect([who, res.statusCode]).toEqual([who, 403]);
    }
    expect(t.books.roomBooks).not.toHaveBeenCalled();
    expect(t.books.ownPending).not.toHaveBeenCalled();
  });
});

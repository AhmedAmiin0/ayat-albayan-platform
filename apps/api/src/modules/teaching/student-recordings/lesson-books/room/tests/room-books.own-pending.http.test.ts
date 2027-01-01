import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ar } from '@/common/infra/i18n/server-text';
import {
  LESSON_ID,
  roomApp,
} from '@/modules/teaching/student-recordings/lesson-books/room/room.fakes';
import {
  BOOK_ID,
  LESSON_TEACHER,
} from '@/modules/teaching/student-recordings/lesson-books/testing';

type App = Awaited<ReturnType<typeof roomApp>>;
const url = `/lessons/${LESSON_ID}/books`;
const pending = { id: BOOK_ID, title: 'كتابي', status: 'processing', failure_reason: null };

// The sheet says when the teacher's own upload is still being prepared or why it failed, so the
// list answers those beside the ready books (an additive field: older apps ignore it).
describe('GET /lessons/:id/books: own uploads still on their way', () => {
  let t: App;
  beforeAll(async () => {
    t = await roomApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => vi.clearAllMocks());

  it("lists the lesson teacher's own books being prepared, and failed ones by reason", async () => {
    const failed = { ...pending, status: 'failed', failure_reason: ar.bookApi.failure.locked };
    t.books.ownPending.mockResolvedValueOnce([pending, failed]);
    const res = await t.call({ method: 'GET', url, who: 'teacher' });
    expect(res.json().own_pending).toEqual([
      { id: BOOK_ID, title: 'كتابي', status: 'processing', failure: null },
      { id: BOOK_ID, title: 'كتابي', status: 'failed', failure: 'locked' },
    ]);
  });

  it('reads failures of the last 30 minutes only, by the server clock', async () => {
    const before = Date.now();
    await t.call({ method: 'GET', url, who: 'teacher' });
    const [teacher, since] = t.books.ownPending.mock.calls[0] ?? [];
    expect(teacher).toBe(LESSON_TEACHER);
    const ago = before - (since?.getTime() ?? 0);
    expect(ago).toBeGreaterThanOrEqual(30 * 60_000 - 1000);
    expect(ago).toBeLessThanOrEqual(30 * 60_000 + 1000);
  });

  it('another teacher is refused before any own upload is read', async () => {
    const res = await t.call({ method: 'GET', url, who: 'uploader' });
    expect(res.statusCode).toBe(403);
    expect(t.books.ownPending).not.toHaveBeenCalled();
  });
});

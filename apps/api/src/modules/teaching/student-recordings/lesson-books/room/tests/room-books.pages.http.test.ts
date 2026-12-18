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
  BOOK_ID,
  LESSON_TEACHER,
  VERSION,
} from '@/modules/teaching/student-recordings/lesson-books/testing';

type App = Awaited<ReturnType<typeof roomApp>>;
const url = `/lessons/${LESSON_ID}/books/${BOOK_ID}/pages`;
const ask = (over: object = {}) => ({ room_token: roomToken(), from: 1, to: 2, ...over });
const ROOT = `${BOOK_ID}/${VERSION}`;

describe('POST /lessons/:id/books/:bookId/pages: a participant of this room, while it is open', () => {
  let t: App;
  beforeAll(async () => {
    t = await roomApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => vi.clearAllMocks());

  it('signs the pages and thumbs for 10 minutes, each with its size from the manifest', async () => {
    const before = Date.now();
    const res = await t.call({ method: 'POST', url, body: ask() });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body).toMatchObject({ book_id: BOOK_ID, version: VERSION, page_count: 4 });
    expect(body.pages).toEqual(
      [1, 2].map((page) => ({
        page,
        url: `https://files.test/${ROOT}/pages/${page}.jpg?sig`,
        thumb_url: `https://files.test/${ROOT}/thumbs/${page}.jpg?sig`,
        w: 1280,
        h: 1800 + page,
      })),
    );
    expect(t.storage.signedDownloads).toHaveBeenCalledWith(
      expect.objectContaining({ bucket: 'lesson-books', seconds: 600 }),
    );
    const expires = Date.parse(body.expires_at) - before;
    expect(expires).toBeGreaterThanOrEqual(600_000);
    expect(expires).toBeLessThan(610_000);
    expect(t.books.mayOpen).toHaveBeenCalledWith(BOOK_ID, LESSON_TEACHER);
  });

  it("a guardian's token of the same room reads too; the range stops at the last page", async () => {
    const res = await t.call({
      method: 'POST',
      url,
      body: ask({ room_token: roomToken(LESSON_ID, 'guardian'), from: 3, to: 7 }),
    });
    expect(res.json().pages.map((p: { page: number }) => p.page)).toEqual([3, 4]);
  });

  it("another family's room token is 403, nothing read or signed", async () => {
    const res = await t.call({
      method: 'POST',
      url,
      body: ask({ room_token: roomToken(OTHER_LESSON) }),
    });
    expect([res.statusCode, res.json().code]).toEqual([403, 'book_pages_refused']);
    expect(t.storage.signedDownloads).not.toHaveBeenCalled();
    expect(t.books.byId).not.toHaveBeenCalled();
  });

  it('a forged or garbled token is 403', async () => {
    const forged = `${roomToken().slice(0, -4)}AAAA`;
    expect(
      (await t.call({ method: 'POST', url, body: ask({ room_token: forged }) })).statusCode,
    ).toBe(403);
    expect((await t.call({ method: 'POST', url, body: ask({ room_token: 'x' }) })).statusCode).toBe(
      403,
    );
  });

  it('after the lesson (window closed, or ended for everyone) is 403', async () => {
    const past = { ...LESSON, starts_at: '2026-01-01T09:00:00Z', ends_at: '2026-01-01T09:30:00Z' };
    t.classroom.lesson.mockResolvedValueOnce(past);
    expect((await t.call({ method: 'POST', url, body: ask() })).statusCode).toBe(403);
    t.classroom.lesson.mockResolvedValueOnce({
      ...LESSON,
      room_ended_at: new Date().toISOString(),
    });
    expect((await t.call({ method: 'POST', url, body: ask() })).statusCode).toBe(403);
    expect(t.storage.signedDownloads).not.toHaveBeenCalled();
  });

  it("a book the lesson's teacher may not open (another's own, disabled, unassigned) is 403", async () => {
    t.books.mayOpen.mockResolvedValueOnce(false);
    expect((await t.call({ method: 'POST', url, body: ask() })).statusCode).toBe(403);
    t.books.byId.mockResolvedValueOnce(aBook().ready(4).disabled().build());
    expect((await t.call({ method: 'POST', url, body: ask() })).statusCode).toBe(403);
    t.books.byId.mockResolvedValueOnce(aBook().build());
    expect((await t.call({ method: 'POST', url, body: ask() })).statusCode).toBe(403);
    expect(t.storage.signedDownloads).not.toHaveBeenCalled();
  });

  it('more than 5 pages is 400; a range past the last page is 400', async () => {
    expect((await t.call({ method: 'POST', url, body: ask({ from: 1, to: 6 }) })).statusCode).toBe(
      400,
    );
    const res = await t.call({ method: 'POST', url, body: ask({ from: 5, to: 5 }) });
    expect([res.statusCode, res.json().code]).toEqual([400, 'book_page_out_of_range']);
  });
});

describe('pages on a server without a classroom', () => {
  it('503 classroom_not_configured', async () => {
    const t = await roomApp(null);
    const res = await t.call({ method: 'POST', url, body: ask() });
    expect([res.statusCode, res.json().code]).toEqual([503, 'classroom_not_configured']);
    await t.app.close();
  });
});

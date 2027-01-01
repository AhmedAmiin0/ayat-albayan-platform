import { lessonBookRoutes } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../../../core/http/testing/answering-call';
import { BOOK_ID, VERSION } from '../../testing/book-state.builder';
import {
  aBookPagesAnswer,
  aRoomBook,
  LESSON_ID,
  LESSON_ROOM,
} from '../../testing/lesson-book.builder';
import { BOOK_PAGE_STALE_MS, bookKeys, bookPageQuery, roomBooksQuery } from '..';

const at = { target: LESSON_ROOM, token: 'room-token', bookId: BOOK_ID, version: VERSION };

describe('book queries (docs/74)', () => {
  it("reads the lesson's books, typed ones included, under the list route key", async () => {
    const books = { books: [aRoomBook()] };
    const api = answeringCall(books);
    const query = roomBooksQuery(api.call, LESSON_ROOM);
    expect(bookKeys.lesson).toBe(lessonBookRoutes.list.key);
    expect(query.queryKey).toEqual(bookKeys.lesson.of({ id: LESSON_ID, typed: '1' }));
    expect(await query.queryFn()).toEqual({ books: [{ ...aRoomBook(), kind: 'pdf' }] });
  });

  it('keys a page by book, version and page, never by the room token', () => {
    const query = bookPageQuery(answeringCall({}).call, { ...at, page: 3 });
    expect(query.queryKey).toEqual(['books', BOOK_ID, VERSION, 'page', 3]);
    expect(bookKeys.pages(BOOK_ID, VERSION)).toEqual(['books', BOOK_ID, VERSION, 'page']);
    expect(query.staleTime).toBe(BOOK_PAGE_STALE_MS);
    expect(JSON.stringify(query.queryKey)).not.toContain('room-token');
  });

  it('asks for one page with the room token in the body and answers it with the count', async () => {
    const api = answeringCall(aBookPagesAnswer({ page: 3, count: 12 }));
    const query = bookPageQuery(api.call, { ...at, page: 3 });
    const read = await query.queryFn();
    expect(read).toMatchObject({ count: 12, page: { page: 3, w: 1280, h: 1810 } });
    expect(api.writes()).toEqual([
      {
        method: 'POST',
        path: `/lessons/${LESSON_ID}/books/${BOOK_ID}/pages`,
        body: { room_token: 'room-token', from: 3, to: 3 },
      },
    ]);
  });

  it('fails when the answer lacks the page asked for', async () => {
    const api = answeringCall(aBookPagesAnswer({ page: 4, count: 12 }));
    const query = bookPageQuery(api.call, { ...at, page: 3 });
    await expect(query.queryFn()).rejects.toThrow('book_page_missing');
  });
});

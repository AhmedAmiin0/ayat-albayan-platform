import { describe, expect, it } from 'vitest';
import { BOOK_ID, OTHER_BOOK_ID, VERSION } from '../../testing/book-state.builder';
import { aRoomBook } from '../../testing/lesson-book.builder';
import { BOOKS_SEARCH_PAST, openTitle, sheetBooks } from '..';

const books = Array.from({ length: 10 }, (_, i) =>
  aRoomBook({
    id: `00000000-0000-4000-8000-00000000000${i}`,
    title: i === 3 ? 'نور البيان' : `ورقة عمل ${i}`,
    created_at: `2026-12-0${i}T10:00:00.000Z`.replace('-00T', '-10T'),
  }),
);

describe('the «الكتب» sheet', () => {
  it('lists the most recent book first', () => {
    const list = sheetBooks(
      [
        aRoomBook({ id: BOOK_ID, created_at: '2026-01-01T00:00:00.000Z' }),
        aRoomBook({ id: OTHER_BOOK_ID, created_at: '2026-06-01T00:00:00.000Z' }),
      ],
      '',
    );
    expect(list.books.map((b) => b.id)).toEqual([OTHER_BOOK_ID, BOOK_ID]);
    expect(list.search).toBe(false);
  });

  it('offers a search past eight books and filters by title, ignoring case and spaces', () => {
    expect(BOOKS_SEARCH_PAST).toBe(8);
    const all = sheetBooks(books, '');
    expect(all.search).toBe(true);
    expect(all.books).toHaveLength(10);
    expect(sheetBooks(books, '  نور ').books.map((b) => b.title)).toEqual(['نور البيان']);
    expect(sheetBooks(books.slice(0, 8), '').search).toBe(false);
  });

  it('names the open book from the list, or nothing when it is not listed', () => {
    expect(openTitle([aRoomBook()], { id: BOOK_ID, version: VERSION })).toBe('نور البيان');
    expect(openTitle([aRoomBook()], { id: OTHER_BOOK_ID, version: VERSION })).toBeNull();
    expect(openTitle([aRoomBook()], null)).toBeNull();
  });
});

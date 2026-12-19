import type { LessonRoomBook } from '@ab/shared';
import type { OpenBook } from '../model';

/** The sheet shows a search field once it lists more books than this (docs/74). */
export const BOOKS_SEARCH_PAST = 8;

const byNewest = (a: LessonRoomBook, b: LessonRoomBook): number =>
  b.created_at.localeCompare(a.created_at);

const matches =
  (query: string) =>
  (book: LessonRoomBook): boolean =>
    book.title.toLocaleLowerCase().includes(query);

/** The sheet's books, most recent first, filtered by the search once it shows. */
export function sheetBooks(
  books: readonly LessonRoomBook[],
  query: string,
): { books: LessonRoomBook[]; search: boolean } {
  const search = books.length > BOOKS_SEARCH_PAST;
  const wanted = search ? query.trim().toLocaleLowerCase() : '';
  return { books: books.filter(matches(wanted)).slice().sort(byNewest), search };
}

/** The open book's title as the teacher's list names it; null when it is not there. */
export const openTitle = (books: readonly LessonRoomBook[], open: OpenBook | null): string | null =>
  books.find((b) => b.id === open?.id)?.title ?? null;

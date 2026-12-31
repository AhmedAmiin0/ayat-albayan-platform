import type { LessonBook, OwnPendingBook } from '@ab/shared';
import { uploadsToLibrary, type RoomBookList } from '../pages';

const rowOf = ({ id, title }: LessonBook): OwnPendingBook => ({
  id,
  title,
  status: 'processing',
  failure: null,
});

/** Would the server name this book in this list: a library file or a teacher's own, as it takes. */
const takes = (list: RoomBookList, book: LessonBook): boolean =>
  list.can_upload !== false && uploadsToLibrary(list) === (book.audience !== 'owner');

/**
 * The list with the book just sent among the own uploads, so its row shows and the list is read
 * again until the book is ready even when the read right after the upload fails.
 */
export function withSentBook(
  book: LessonBook,
  list: RoomBookList | undefined,
): RoomBookList | undefined {
  const pending = list?.own_pending;
  if (!list || !pending || book.status !== 'processing' || !takes(list, book)) return list;
  return { ...list, own_pending: [rowOf(book), ...pending.filter((row) => row.id !== book.id)] };
}

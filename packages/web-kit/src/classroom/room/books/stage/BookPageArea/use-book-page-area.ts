import { useBookPage, useBookStatus } from '@ab/client-core/books';
import { bookPagerOf } from '@ab/web-kit/classroom/room/books/stage/BookPager/book-pager.helpers';
import type { BookPageAreaProps } from './BookPageArea.types';

/** The page on screen with its place in the book; the teacher turns it for everyone. */
export function useBookPageArea({ room, at }: BookPageAreaProps) {
  const status = useBookStatus(room.store);
  const read = useBookPage(at.access, { book: at.book, page: status.page });
  return {
    view: read.data ?? null,
    failed: read.isError,
    retry: () => void read.refetch(),
    pager: bookPagerOf(room.store, { status, count: read.data?.count ?? null }),
  };
}

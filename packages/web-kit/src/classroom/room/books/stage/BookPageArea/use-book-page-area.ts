import { useBookPage, useBookStatus } from '@ab/client-core/books';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { mushafNumber } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-numbers';
import type { BookPageAreaProps } from './BookPageArea.types';

/** The page on screen with its place in the book; the teacher turns it for everyone. */
export function useBookPageArea({ room, at }: BookPageAreaProps) {
  const status = useBookStatus(room.store);
  const read = useBookPage(at.access, { book: at.book, page: status.page });
  const count = read.data?.count ?? null;
  const where = t.bookRoom.where
    .replace('{page}', mushafNumber(status.page))
    .replace('{count}', count === null ? '…' : mushafNumber(count));
  return {
    view: read.data ?? null,
    failed: read.isError,
    retry: () => void read.refetch(),
    where,
    turns: status.leads,
    atFirst: status.page <= 1,
    atLast: count === null || status.page >= count,
    prev: () => room.store.prev(),
    next: () => room.store.next(),
  };
}

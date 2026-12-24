import type { BookStore } from '@ab/client-core/books';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { mushafNumber } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-numbers';
import type { BookPagerProps } from './BookPager.types';

interface PagerInput {
  status: { page: number; leads: boolean };
  /** Null while the book's page count is not known yet. */
  count: number | null;
}

/** The pager of the page on screen: its place, and the turns the teacher may make. */
export function bookPagerOf(store: BookStore, { status, count }: PagerInput): BookPagerProps {
  const where = t.bookRoom.where
    .replace('{page}', mushafNumber(status.page))
    .replace('{count}', count === null ? '…' : mushafNumber(count));
  return {
    where,
    turns: status.leads,
    atFirst: status.page <= 1,
    atLast: count === null || status.page >= count,
    prev: () => store.prev(),
    next: () => store.next(),
  };
}

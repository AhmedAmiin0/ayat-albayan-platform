import { useBookStatus, useTypedPage } from '@ab/client-core/books';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { bookPagerOf } from '@ab/web-kit/classroom/room/books/stage/BookPager/book-pager.helpers';
import { locatorOf } from '@ab/web-kit/classroom/room/books/typed/word-key';
import { useWordSlide } from '@ab/web-kit/classroom/room/slide';
import type { TypedPageAreaProps } from './TypedPageArea.types';

/**
 * The typed page on screen, read once per version; the teacher turns it for everyone. A slide
 * over its words goes to the pen (docs/82 §5).
 */
export function useTypedPageArea({ room, at, pen }: TypedPageAreaProps) {
  const status = useBookStatus(room.store);
  const read = useTypedPage(at.access, { book: at.book, page: status.page });
  return {
    book: read.book,
    view: read.view,
    failed: read.failed,
    retry: read.retry,
    words: { loading: t.bookRoom.typed.loading, failed: t.bookRoom.typed.failed },
    marking: { room, pen },
    slide: useWordSlide({
      on: status.canMark,
      page: status.page,
      attribute: 'data-at',
      slide: (word) => pen.slideWord(locatorOf(word)),
      end: () => pen.slideEnd(),
    }),
    pager: bookPagerOf(room.store, { status, count: read.view?.count ?? null }),
  };
}

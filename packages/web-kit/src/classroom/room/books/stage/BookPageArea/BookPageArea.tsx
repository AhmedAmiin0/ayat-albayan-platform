import { BookPage } from '@ab/web-kit/classroom/room/books/stage/BookPage';
import { BookPager } from '@ab/web-kit/classroom/room/books/stage/BookPager';
import { BookPageStatus } from '@ab/web-kit/classroom/room/books/stage/BookPageStatus';
import type { BookPageAreaProps } from './BookPageArea.types';
import { useBookPageArea } from './use-book-page-area';

/** The page and its place in the book; previous and next for the teacher. */
export function BookPageArea(props: BookPageAreaProps) {
  const a = useBookPageArea(props);
  return (
    <>
      <BookPager {...a.pager} />
      {a.view ? (
        <BookPage room={props.room} view={a.view} pen={props.pen} />
      ) : (
        <BookPageStatus failed={a.failed} onRetry={a.retry} />
      )}
    </>
  );
}

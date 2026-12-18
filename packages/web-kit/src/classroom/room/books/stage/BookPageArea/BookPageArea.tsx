import { Icon } from '@ab/web-kit/components/ui/display/icon';
import { IconButton } from '@ab/web-kit/components/ui/form/IconButton';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { BookPage } from '@ab/web-kit/classroom/room/books/stage/BookPage';
import { BookPageStatus } from '@ab/web-kit/classroom/room/books/stage/BookPageStatus';
import type { BookPageAreaProps } from './BookPageArea.types';
import { useBookPageArea } from './use-book-page-area';

/** The page and its place in the book; previous and next for the teacher. */
export function BookPageArea(props: BookPageAreaProps) {
  const a = useBookPageArea(props);
  return (
    <>
      <div className="flex items-center justify-center gap-2">
        {a.turns && (
          <IconButton
            label={t.bookRoom.prev}
            data-testid="book-prev"
            disabled={a.atFirst}
            className="border border-rule-strong"
            onClick={a.prev}
          >
            <Icon name="chevron-right" />
          </IconButton>
        )}
        <p data-testid="book-where" aria-live="polite" className="text-sm text-ink-2">
          {a.where}
        </p>
        {a.turns && (
          <IconButton
            label={t.bookRoom.next}
            data-testid="book-next"
            disabled={a.atLast}
            className="border border-rule-strong"
            onClick={a.next}
          >
            <Icon name="chevron-left" />
          </IconButton>
        )}
      </div>
      {a.view ? (
        <BookPage room={props.room} view={a.view} pen={props.pen} />
      ) : (
        <BookPageStatus failed={a.failed} onRetry={a.retry} />
      )}
    </>
  );
}

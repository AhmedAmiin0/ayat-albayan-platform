import { counted } from '@ab/core';
import { Button } from '@ab/web-kit/components/ui/form/Button';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { SHEET_ROW, SHOWN_TAG } from '@ab/web-kit/classroom/room/books/sheet/sheet-look';
import type { BookListProps } from './BookList.types';

/** The teacher's books; the one on the stage is pressed and says so. */
export function BookList({ books, shownId, onPick }: BookListProps) {
  return (
    <ul aria-label={t.bookRoom.sheet.title} data-testid="books-sheet-list" className="grid gap-2">
      {books.map((book) => (
        <li key={book.id}>
          <Button
            type="button"
            variant="secondary"
            aria-pressed={book.id === shownId}
            className={SHEET_ROW}
            onClick={() => onPick(book)}
          >
            <span className="truncate font-semibold">{book.title}</span>
            <span className="flex shrink-0 items-center gap-2 text-2xs text-ink-3">
              {book.id === shownId && <span className={SHOWN_TAG}>{t.bookRoom.sheet.shown}</span>}
              {counted(t.bookRoom.sheet.pages, book.page_count)}
            </span>
          </Button>
        </li>
      ))}
      {books.length === 0 && <li className="text-sm text-ink-3">{t.bookRoom.sheet.noMatch}</li>}
    </ul>
  );
}

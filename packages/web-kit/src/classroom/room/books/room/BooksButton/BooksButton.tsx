import { BooksSheet } from '@ab/web-kit/classroom/room/books/sheet/BooksSheet';
import { RoomButton } from '@ab/web-kit/classroom/room/components/RoomButton';
import type { BooksButtonProps } from './BooksButton.types';
import { useBooksButton } from './use-books-button';

/**
 * With books on, the leader's books button opens the sheet that puts the Quran or a book on the
 * stage; it takes the place of the mushaf's own share button.
 */
export function BooksButton(props: BooksButtonProps) {
  const b = useBooksButton(props);
  if (b.access === null) return null;
  return (
    <>
      <RoomButton
        icon="book"
        on={b.on}
        label={b.label}
        data-testid="books-button"
        onClick={props.books.sheet.show}
      />
      {b.sheetShown && <BooksSheet books={props.books} access={b.access} mushaf={props.mushaf} />}
    </>
  );
}

import type { BookKind } from '@ab/shared';
import type { MushafStore } from '../../mushaf';
import type { OpenBook } from '../model';
import type { BookStore } from '../store';

interface SheetActionsInput {
  books: BookStore;
  mushaf: Pick<MushafStore, 'open' | 'close'>;
  /** Closes the sheet once a choice is made. */
  hide: () => void;
}

/** A row of the room's list or an open book; a row of kind text opens a typed book. */
type Pickable = OpenBook & { kind?: BookKind };

const toOpenBook = ({ id, version, kind, typed }: Pickable): OpenBook => ({
  id,
  version,
  ...((kind === 'text' || typed === true) && { typed: true as const }),
});

const isShown = (books: BookStore, next: OpenBook): boolean => {
  const { book } = books.state.getState();
  return book?.id === next.id && book.version === next.version;
};

/** The page the last book was hidden on, when this is that book; else its first one. */
const pageToOpen = (books: BookStore, next: OpenBook): number => {
  const { last } = books.state.getState();
  const same = last?.book.id === next.id && last.book.version === next.version;
  return same ? last.page : 1;
};

/** The sheet's three choices. */
interface SheetActions {
  showQuran: () => void;
  showBook: (next: Pickable) => void;
  stop: () => void;
}

/** The books sheet's choices: one thing on the stage at a time, then the sheet closes. */
export function sheetActions({ books, mushaf, hide }: SheetActionsInput): SheetActions {
  const done = (show: () => void) => {
    show();
    hide();
  };
  return {
    showQuran: () =>
      done(() => {
        books.close();
        books.forgetLast();
        mushaf.open();
      }),
    // Opening the shown book again would send everyone back to its first page.
    showBook: (next: Pickable) =>
      done(() => {
        const book = toOpenBook(next);
        if (isShown(books, book)) return;
        mushaf.close();
        books.open(book, pageToOpen(books, book));
      }),
    stop: () =>
      done(() => {
        books.close();
        mushaf.close();
      }),
  };
}

import type { MushafStore } from '../../mushaf';
import type { OpenBook } from '../model';
import type { BookStore } from '../store';

interface SheetActionsInput {
  books: BookStore;
  mushaf: Pick<MushafStore, 'open' | 'close'>;
  /** Closes the sheet once a choice is made. */
  hide: () => void;
}

const isShown = (books: BookStore, next: OpenBook): boolean => {
  const { book } = books.state.getState();
  return book?.id === next.id && book.version === next.version;
};

/** The sheet's three choices. */
interface SheetActions {
  showQuran: () => void;
  showBook: (next: OpenBook) => void;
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
        mushaf.open();
      }),
    // Opening the shown book again would send everyone back to its first page.
    showBook: (next: OpenBook) =>
      done(() => {
        if (isShown(books, next)) return;
        mushaf.close();
        books.open(next);
      }),
    stop: () =>
      done(() => {
        books.close();
        mushaf.close();
      }),
  };
}

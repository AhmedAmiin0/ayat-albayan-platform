import type { MushafStore } from '../../mushaf';
import type { OpenBook } from '../model';
import type { BookStore } from '../store';

interface SheetActionsInput {
  books: BookStore;
  mushaf: Pick<MushafStore, 'open' | 'close'>;
  /** Closes the sheet once a choice is made. */
  hide: () => void;
}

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
    showBook: (next: OpenBook) =>
      done(() => {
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

import type { BookState, LastBook, OpenBook } from './book.types';

export const initialBookState = (): BookState => ({
  book: null,
  last: null,
  page: 1,
  studentPerm: false,
  marks: {},
  bands: {},
  words: {},
  pointers: {},
  notes: {},
});

const bookKey = (b: OpenBook | null): string =>
  b === null ? '' : `${b.id}:${b.version}:${String(b.typed === true)}`;

export const sameBook = (a: OpenBook | null, b: OpenBook | null): boolean =>
  bookKey(a) === bookKey(b);

/** What to remember when `next` takes the stage: the book that leaves it, else as before. */
export const lastAfter = (
  { book, page, last }: Pick<BookState, 'book' | 'page' | 'last'>,
  next: OpenBook | null,
): LastBook | null => (book === null || sameBook(book, next) ? last : { book, page });

/** The book open now is the one `mark` was put on. */
export const onOpenBook = (
  state: Pick<BookState, 'book'>,
  mark: { b: string; v: string },
): boolean => state.book?.id === mark.b && state.book.version === mark.v;

/**
 * A PDF book is open: rings and bands go on its page image. A typed book has none, so a spot
 * from a client that never opened it (an older phone that dropped the typed open) is dropped.
 */
export const isImageBook = (book: OpenBook | null): book is OpenBook =>
  book !== null && book.typed !== true;

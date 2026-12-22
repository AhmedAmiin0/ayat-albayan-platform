import type { BookState } from './book.types';

export const initialBookState = (): BookState => ({
  book: null,
  page: 1,
  studentPerm: false,
  marks: {},
  bands: {},
  words: {},
  pointers: {},
  notes: {},
});

/** The book open now is the one `mark` was put on. */
export const onOpenBook = (
  state: Pick<BookState, 'book'>,
  mark: { b: string; v: string },
): boolean => state.book?.id === mark.b && state.book.version === mark.v;

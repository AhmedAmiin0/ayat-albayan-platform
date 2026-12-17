import type { BookState } from './book.types';

export const initialBookState = (): BookState => ({
  book: null,
  page: 1,
  studentPerm: false,
  marks: {},
  pointers: {},
  notes: {},
});

/** A copy of `record` without `key`, or the same record when it has no such key. */
export function without<V>(
  record: Readonly<Record<string, V>>,
  key: string,
): Readonly<Record<string, V>> {
  if (record[key] === undefined) return record;
  return Object.fromEntries(Object.entries(record).filter(([k]) => k !== key));
}

/** The book open now is the one `mark` was put on. */
export const onOpenBook = (
  state: Pick<BookState, 'book'>,
  mark: { b: string; v: string },
): boolean => state.book?.id === mark.b && state.book.version === mark.v;

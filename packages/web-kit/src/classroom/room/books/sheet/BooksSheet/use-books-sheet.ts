import { sheetBooks, useBookStatus, useLessonBooks, type OpenBook } from '@ab/client-core/books';
import { useMushafOpen } from '@ab/client-core/mushaf';
import type { LessonRoomBookList } from '@ab/shared';
import { useState } from 'react';
import type { BooksSheetProps } from './BooksSheet.types';

/**
 * The teacher's books sheet: the Quran first when its switch is on, then every ready book
 * open to them, most recent first. One thing is on the stage at a time.
 */
export function useBooksSheet({ books, access, mushaf }: BooksSheetProps) {
  const [query, setQuery] = useState('');
  const read = useLessonBooks({ call: access.call, lessonId: access.lessonId, on: true });
  const { book } = useBookStatus(books.store);
  const quranOn = useMushafOpen(mushaf.mushaf);
  const done = (show: () => void) => {
    show();
    books.sheet.hide();
  };
  return {
    read,
    retry: () => void read.refetch(),
    isEmpty: (data: LessonRoomBookList) => data.books.length === 0,
    list: sheetBooks(read.data?.books ?? [], query),
    query,
    setQuery,
    quran: mushaf.canShare,
    quranOn,
    shownId: book?.id ?? null,
    anyShown: book !== null || quranOn,
    showQuran: () =>
      done(() => {
        books.store.close();
        mushaf.mushaf.open();
      }),
    showBook: (next: OpenBook) =>
      done(() => {
        mushaf.mushaf.close();
        books.store.open(next);
      }),
    stop: () =>
      done(() => {
        books.store.close();
        mushaf.mushaf.close();
      }),
  };
}

import {
  listRefused,
  ownPendingOf,
  saysToLibrary,
  sheetActions,
  sheetBooks,
  useRoomBookList,
  uploadsHere,
  useStageShown,
} from '@ab/client-core/books';
import type { LessonRoomBookList } from '@ab/shared';
import { useState } from 'react';
import type { BooksSheetProps } from './BooksSheet.types';

/**
 * The teacher's books sheet: the Quran first when its switch is on, then every ready book
 * open to them, most recent first. One thing is on the stage at a time.
 */
export function useBooksSheet({ books, access, mushaf }: BooksSheetProps) {
  const [query, setQuery] = useState('');
  const read = useRoomBookList({ call: access.call, target: access.target, on: true });
  const shown = useStageShown(books.store, mushaf.mushaf);
  const hide = books.sheet.hide;
  return {
    read,
    refused: listRefused(read.error),
    retry: () => void read.refetch(),
    isEmpty: (data: LessonRoomBookList) => data.books.length === 0,
    list: sheetBooks(read.data?.books ?? [], query),
    own: ownPendingOf(read.data),
    uploads: uploadsHere({ target: access.target, canUpload: books.canUpload, list: read.data }),
    toLibrary: saysToLibrary(read.data),
    query,
    setQuery,
    quran: mushaf.canShare,
    quranOn: shown.quran,
    shownId: shown.book?.id ?? null,
    anyShown: shown.any,
    ...sheetActions({ books: books.store, mushaf: mushaf.mushaf, hide }),
  };
}

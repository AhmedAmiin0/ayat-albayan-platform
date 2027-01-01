import {
  listRefused,
  ownPendingOf,
  saysToLibrary,
  sheetActions,
  sheetBooks,
  useRoomBookList,
  uploadsHere,
  useStageShown,
  type RoomBookList,
} from '@ab/client-core/books';
import { useState } from 'react';
import { type, useTheme } from '../../../../theme';
import { t } from '../../../../lib/i18n/i18n';
import type { BooksSheetProps } from './BooksSheet.types';

const NO_ACCESS = {
  call: () => Promise.reject(new Error('no room')),
  target: { kind: 'lesson', id: '' },
} as const;

const emptyWord = (list: ReturnType<typeof sheetBooks>, own: readonly unknown[]): string | null => {
  if (list.books.length + own.length > 0) return null;
  return list.search ? t.bookRoom.sheet.noMatch : t.bookRoom.sheet.empty;
};

const errorWord = (error: unknown): string =>
  listRefused(error) ? t.bookRoom.sheet.teacherOnly : t.bookRoom.sheet.failed;

/** The one line about the list itself: loading, why it is not here, or that it is empty. */
const noteOf = (read: ReturnType<typeof useRoomBookList>, empty: string | null) =>
  ({
    pending: t.bookRoom.sheet.loading,
    error: errorWord(read.error),
    success: empty,
  })[read.status];

/** The upload's ports where this room would show the file (a meeting says so in its list). */
const uploadsOf = ({ access, uploads }: BooksSheetProps['books'], list: RoomBookList | undefined) =>
  uploadsHere({ target: (access ?? NO_ACCESS).target, canUpload: true, list }) ? uploads : null;

/** The teacher's books, read only while the sheet shows and the room can read them. */
function useSheetList({ books }: BooksSheetProps, query: string) {
  const access = books.access ?? NO_ACCESS;
  const on = books.sheet.shown && books.access !== null;
  const read = useRoomBookList({ call: access.call, target: access.target, on });
  const list = sheetBooks(read.data?.books ?? [], query);
  const own = ownPendingOf(read.data);
  return {
    read,
    list,
    own,
    uploads: uploadsOf(books, read.data),
    toLibrary: saysToLibrary(read.data),
    note: noteOf(read, emptyWord(list, own)),
    mayRetry: read.isError && !listRefused(read.error),
  };
}

/**
 * The teacher's books sheet (the web's use-books-sheet): the Quran first when its switch is on,
 * then every ready book open to them, most recent first.
 */
export function useBooksSheet(props: BooksSheetProps) {
  const [query, setQuery] = useState('');
  const sheet = useSheetList(props, query);
  const { books, mushaf } = props;
  const shown = useStageShown(books.store, mushaf.mushaf);
  const { color } = useTheme();
  return {
    hint: { fontSize: type.size.sm, color: color.ink2 },
    words: t.bookRoom.sheet,
    ...sheet,
    retry: () => void sheet.read.refetch(),
    query,
    setQuery,
    quran: mushaf.canShare,
    shownId: shown.book?.id ?? null,
    anyShown: shown.any,
    ...sheetActions({ books: books.store, mushaf: mushaf.mushaf, hide: books.sheet.hide }),
  };
}

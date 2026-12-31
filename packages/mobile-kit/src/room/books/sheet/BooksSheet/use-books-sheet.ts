import {
  ownPendingOf,
  sheetActions,
  sheetBooks,
  useRoomBookList,
  uploadsHere,
  uploadsToLibrary,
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

const wordOf = (list: { search: boolean }): string =>
  list.search ? t.bookRoom.sheet.noMatch : t.bookRoom.sheet.empty;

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
  const nothing = list.books.length + own.length === 0;
  return {
    read,
    list,
    own,
    uploads: uploadsOf(books, read.data),
    toLibrary: uploadsToLibrary(books.store.me.role, read.data),
    empty: read.isSuccess && nothing,
    emptyWord: wordOf(list),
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

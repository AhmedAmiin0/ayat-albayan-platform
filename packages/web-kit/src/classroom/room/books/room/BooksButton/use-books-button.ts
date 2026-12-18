import { useBookStatus } from '@ab/client-core/books';
import { useMushafOpen } from '@ab/client-core/mushaf';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { BooksButtonProps } from './BooksButton.types';

export function useBooksButton({ books, mushaf }: BooksButtonProps) {
  const { book } = useBookStatus(books.store);
  const quran = useMushafOpen(mushaf.mushaf);
  const on = book !== null || quran;
  return {
    on,
    label: on ? t.bookRoom.button.on : t.bookRoom.button.start,
    /** Null hides the button: not a leader with books on in a lesson. */
    access: books.canShare ? books.access : null,
    sheetShown: books.sheet.shown,
  };
}

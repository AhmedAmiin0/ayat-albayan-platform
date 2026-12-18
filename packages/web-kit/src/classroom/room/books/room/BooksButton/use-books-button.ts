import { useStageShown } from '@ab/client-core/books';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { BooksButtonProps } from './BooksButton.types';

export function useBooksButton({ books, mushaf }: BooksButtonProps) {
  const on = useStageShown(books.store, mushaf.mushaf).any;
  return {
    on,
    label: on ? t.bookRoom.button.on : t.bookRoom.button.start,
    /** Null hides the button: not a leader with books on in a lesson. */
    access: books.canShare ? books.access : null,
    sheetShown: books.sheet.shown,
  };
}

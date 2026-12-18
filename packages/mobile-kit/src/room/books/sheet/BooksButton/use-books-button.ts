import { useStageShown } from '@ab/client-core/books';
import { t } from '../../../../lib/i18n/i18n';
import type { BooksButtonProps } from './BooksButton.types';

/** On while anything is shared; shown to a leader whose room can read its books. */
export function useBooksButton({ books, mushaf }: BooksButtonProps) {
  const { any } = useStageShown(books.store, mushaf.mushaf);
  const shown = books.canShare && books.access !== null;
  return { on: any, label: any ? t.bookRoom.button.on : t.bookRoom.button.start, shown };
}

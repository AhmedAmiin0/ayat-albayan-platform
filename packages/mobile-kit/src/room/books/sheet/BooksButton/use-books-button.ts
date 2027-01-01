import { useStageShown } from '@ab/client-core/books';
import { t } from '../../../../lib/i18n/i18n';
import type { BooksButtonProps } from './BooksButton.types';

/** On while anything is shared; `access` null hides it: not a leader whose room reads books. */
export function useBooksButton({ books, mushaf }: BooksButtonProps) {
  const { any } = useStageShown(books.store, mushaf.mushaf);
  const access = books.canShare ? books.access : null;
  return { on: any, label: t.bookRoom.button.start, access };
}

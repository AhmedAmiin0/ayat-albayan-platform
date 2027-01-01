import type { BookPen } from '@ab/client-core/books';
import type { TypedBook } from '@ab/shared';

export interface LetterSheetProps {
  pen: BookPen;
  /** The typed book on screen; null while its text loads. */
  book: TypedBook | null;
  /** The mushaf font's family once loaded. */
  face: string | undefined;
}

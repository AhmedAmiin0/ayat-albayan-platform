import type { BookPen } from '@ab/client-core/books';
import type { TypedBook } from '@ab/shared';

export interface LetterDialogProps {
  pen: BookPen;
  book: TypedBook;
}

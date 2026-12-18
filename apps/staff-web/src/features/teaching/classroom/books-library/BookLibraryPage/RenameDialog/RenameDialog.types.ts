import type { LessonBook } from '@ab/shared';

export interface RenameDialogProps {
  book: LessonBook;
  onClose: () => void;
}

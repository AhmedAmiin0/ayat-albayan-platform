import type { LessonBook } from '@ab/shared';

export interface ReadDialogProps {
  book: LessonBook;
  onClose: () => void;
}

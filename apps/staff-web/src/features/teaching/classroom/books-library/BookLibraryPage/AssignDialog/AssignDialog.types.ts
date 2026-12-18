import type { LessonBook } from '@ab/shared';

export interface AssignDialogProps {
  book: LessonBook;
  onClose: () => void;
}

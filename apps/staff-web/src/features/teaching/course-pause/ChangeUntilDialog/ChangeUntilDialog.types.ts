import type { CoursePauseView } from '@ab/shared';

export interface ChangeUntilDialogProps {
  studentId: string;
  pause: Pick<CoursePauseView, 'from_date' | 'until_date'>;
  onClose: () => void;
  onDone: (message: string) => void;
}

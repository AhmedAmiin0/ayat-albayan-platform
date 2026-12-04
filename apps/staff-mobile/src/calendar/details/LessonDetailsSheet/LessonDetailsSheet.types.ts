import type { ReactNode } from 'react';
import type { StaffTree as DetailsRole } from '@ab/client-core';
import type { DetailsLesson } from '@/calendar/details/details-text';

export interface LessonDetailsSheetProps<L extends DetailsLesson> {
  /** The lesson to show; null = closed. */
  lesson: L | null;
  role: DetailsRole;
  onClose: () => void;
  /** The row's own actions for this role, under the details. */
  actions?: (lesson: L) => ReactNode;
  /** Mounted inside this modal while open so iOS presents them over it, beside it while closed. */
  sheets?: ReactNode;
  /** Sales' default; false on a lesson she may move or cancel (docs/16 row 37). */
  readOnly?: boolean;
  /** Opened from this student's file: the name is not a link (no second copy of the screen). */
  hereStudentId?: string | undefined;
  /** The teacher's report button goes here, in the current tab (docs/48); else reportHref. */
  onReport?: (lessonId: string) => void;
}

export interface DetailsBodyProps<L extends DetailsLesson> extends Omit<
  LessonDetailsSheetProps<L>,
  'lesson' | 'sheets' | 'readOnly'
> {
  lesson: L;
  readOnly: boolean;
}

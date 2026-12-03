import type { SalesScheduleLesson } from '@ab/shared';

export interface SalesLessonSheetProps {
  lesson: SalesScheduleLesson | null;
  onClose: () => void;
  /** Opened from this student's details, so their name does not reopen that screen. */
  studentId?: string;
}

export interface SheetRights {
  moves: boolean;
  cancels: boolean;
  confirmable: boolean;
}

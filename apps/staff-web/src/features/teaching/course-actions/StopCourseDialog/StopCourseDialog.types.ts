import type { StopChat } from '@/features/teaching/course-actions/StopDoneDialog';

export interface CourseActionDialogProps {
  studentId: string;
  subscriptionId: string;
  onClose: () => void;
  /** After the write and the re-read: the caller's toast. */
  onDone: (message: string) => void;
}

export interface StopCourseDialogProps extends CourseActionDialogProps {
  /** Absent means no open-chat button. */
  chat?: StopChat | undefined;
}

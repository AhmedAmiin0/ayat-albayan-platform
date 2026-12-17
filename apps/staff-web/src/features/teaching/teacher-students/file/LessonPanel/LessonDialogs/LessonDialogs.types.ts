import type { LessonWindowView } from '@ab/shared';
import type { PanelDialog } from '@/features/teaching/teacher-students/file/LessonPanel/LessonPanel.types';

export interface LessonDialogsProps {
  lesson: LessonWindowView | null;
  dialog: PanelDialog;
  tz: string;
  open: (dialog: PanelDialog) => void;
  done: (message: string) => void;
}

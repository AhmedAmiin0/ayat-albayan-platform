import type { LessonWindowView } from '@ab/shared';
import type { PanelForm } from '@/teacher/student-file/LessonPanel/LessonPanel.types';

export interface LessonFormsProps {
  lesson: LessonWindowView | null;
  form: PanelForm;
  tz: string;
  open: (form: PanelForm) => void;
  done: (message: string) => void;
}

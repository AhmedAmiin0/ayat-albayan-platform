import type { MaterialLessonsView } from '@ab/client-core';

/** The student, her zone, the window's next lesson (the default) and its server_now. */
export interface LessonMaterialsProps {
  studentId: string;
  tz: string;
  next: { lesson_id: string; starts_at: string } | null;
  serverNow: string | undefined;
}

export type LessonMaterialsView = MaterialLessonsView;

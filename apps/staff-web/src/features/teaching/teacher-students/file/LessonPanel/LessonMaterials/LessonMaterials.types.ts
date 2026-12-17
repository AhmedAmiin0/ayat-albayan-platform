import type { MaterialLessonsView } from '@ab/client-core';

export interface LessonMaterialsProps {
  studentId: string;
  tz: string;
  /** The chat window's lesson: the next one, the default target. */
  next: { lesson_id: string; starts_at: string } | null;
  /** The chat window read's server_now: it decides which held lesson is the last. */
  serverNow: string | undefined;
}

export type LessonMaterialsView = MaterialLessonsView;

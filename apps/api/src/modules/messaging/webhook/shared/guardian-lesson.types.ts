import type { LessonStatus } from '@ab/catalog';

/** A lesson a guardian's answer names: only one of their own children's counts. */
export interface GuardianAsk {
  lessonId: string;
  guardianId: string;
}

export interface GuardianLesson {
  id: string;
  status: LessonStatus;
}

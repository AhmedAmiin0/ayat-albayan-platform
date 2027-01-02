import type { LessonStatus } from '@ab/catalog';

/** A lesson a guardian's answer names: only one of their own children's counts. */
export interface GuardianAsk {
  lessonId: string;
  guardianId: string;
}

/** One family's lessons from an instant on. */
export interface FamilySince {
  guardianId: string;
  since: Date;
}

/** The lesson one of our messages was about, and whether it still takes place. */
export interface AskedLesson {
  lesson_id: string;
  open: boolean;
}

export interface GuardianLesson {
  id: string;
  status: LessonStatus;
}

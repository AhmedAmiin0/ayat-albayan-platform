import type { MarkedWord } from '@ab/client-core/mushaf';

export interface BatchKeyInput {
  student: string;
  marks: readonly MarkedWord[];
  /** A new idempotency key (a uuid). */
  make: () => string;
}

export interface ClassroomMushafInput {
  lessonId: string;
  /** The join's role once known; only the lesson's teacher saves to the report. */
  role: string | undefined;
  /** A lesson's room (a meeting has no report). */
  lesson: boolean;
}

/** What the save needs of the report form: its students. */
export interface FormStudents {
  entries: readonly { student: { id: string; name: string } }[];
}

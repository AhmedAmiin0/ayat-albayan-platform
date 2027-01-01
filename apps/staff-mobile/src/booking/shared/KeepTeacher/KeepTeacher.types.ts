import type { BookingTeacherOption } from '@ab/schedule';

export interface KeepTeacherProps {
  studentId: string;
  /** The teacher of the last trial or of the missed lesson; null when there is none. */
  teacher: { id: string; name: string } | null;
  /** A line over the button. */
  title?: string;
  onKeep: () => void;
}

export type KeepState = 'offered' | 'none' | 'loading' | 'failed';

/** One program's list of teachers, as far as it was answered. */
export interface ListAnswer {
  data: readonly BookingTeacherOption[] | undefined;
  /** Stays true while a list that failed is asked again. */
  isFetched: boolean;
  isError: boolean;
}

export interface KeepAnswers {
  teacherId: string;
  /** The lists of this student, one a program. */
  hers: readonly ListAnswer[];
  /** The same programs for anybody; asked only when hers miss the teacher. */
  anybody: readonly ListAnswer[];
}

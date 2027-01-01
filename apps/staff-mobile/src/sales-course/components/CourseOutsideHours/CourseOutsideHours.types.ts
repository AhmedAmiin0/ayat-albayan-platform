import type { Conflict } from '@ab/schedule';

/** Staff may book a course outside the teacher's hours once they confirm it. */
export interface OutsideChoice {
  on: boolean;
  allow: () => void;
}

export interface CourseOutsideHoursProps {
  /** The series check's clashes, without the hours ones once confirmed (the API drops them). */
  conflicts: readonly Conflict[];
  /** Absent for the assistant: her hours are never waived. */
  outside: OutsideChoice | undefined;
}

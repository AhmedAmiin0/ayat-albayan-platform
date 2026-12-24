import type { CoverTeacher, StandInTeacherRow } from '@ab/shared';

/** A teacher to choose: the proposal comes with the list, the week with the full answer. */
export type Candidate = CoverTeacher &
  Partial<Pick<StandInTeacherRow, 'lessons_that_week' | 'over_max'>>;

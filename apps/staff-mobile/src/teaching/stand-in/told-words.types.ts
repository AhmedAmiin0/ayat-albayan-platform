import type { CoverRow, CoverTeacher, LeaveChoice } from '@ab/shared';

export interface ToldAsk {
  row: CoverRow;
  choice: LeaveChoice;
  /** The chosen stand-in, while one is chosen. */
  teacher: Pick<CoverTeacher, 'name' | 'is_regular' | 'has_login'> | null;
  viewerTz: string;
}

export interface ToldWords {
  line: string;
  /** What the family reads when the lesson gets another teacher. */
  family: string | null;
}

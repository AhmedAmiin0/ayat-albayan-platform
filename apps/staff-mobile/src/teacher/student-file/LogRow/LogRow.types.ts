import type { TeacherLogRow } from '@ab/shared';
import type { ClockCycle } from '@ab/time';

export interface LogRowProps {
  row: TeacherLogRow;
  /** Whose file this is. */
  studentId: string;
  index: number;
  at: { now: Date; tz: string; cycle: ClockCycle };
}

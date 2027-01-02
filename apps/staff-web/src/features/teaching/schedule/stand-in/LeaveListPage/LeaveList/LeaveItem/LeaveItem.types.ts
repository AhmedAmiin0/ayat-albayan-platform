import type { LeaveWithLessons } from '@ab/shared';
import type { Clock } from '@ab/web-kit';

export interface LeaveItemProps {
  leave: LeaveWithLessons;
  /** The reader's own zone; the days of the leave stay the teacher's. */
  clock: Clock & { tz: string };
}

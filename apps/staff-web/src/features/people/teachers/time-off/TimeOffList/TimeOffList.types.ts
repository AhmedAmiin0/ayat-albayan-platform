import type { TimeOff } from '@ab/shared';

export interface TimeOffListProps {
  teacherId: string;
  /** The teacher's zone: the days are the teacher's own while the leave part is on. */
  tz?: string;
}

/** The time off waiting for a yes, with its span as shown in the row. */
export interface PendingDelete {
  off: TimeOff;
  span: string;
}

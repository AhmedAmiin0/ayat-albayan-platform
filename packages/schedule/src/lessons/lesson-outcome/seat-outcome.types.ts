import type { LessonStatus } from '@ab/catalog';
import type { JoinRole } from '../../classroom';

/** Someone who came into a lesson's room, and the student their join link was made for. */
export interface RoomVisitor {
  role: JoinRole;
  studentId: string | null;
}

/** A lesson of a group course (schedule_rules.counted_on = seat). */
export interface SeatLesson {
  status: LessonStatus;
  ends_at: string;
  /** Seen in its room (tookPlace). */
  held: boolean;
}

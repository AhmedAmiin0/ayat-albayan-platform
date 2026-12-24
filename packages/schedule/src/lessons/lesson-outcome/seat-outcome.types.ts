import type { LessonStatus } from '@ab/catalog';

/** Someone who came into a lesson's room, and the student their join link was made for. */
export interface RoomVisitor {
  role: string;
  studentId: string | null;
}

/** A lesson of a group course (schedule_rules.counted_on = seat). */
export interface SeatLesson {
  status: LessonStatus;
  ends_at: string;
  /** Its teacher taught at least one child in the room (childrenTaught). */
  held: boolean;
}

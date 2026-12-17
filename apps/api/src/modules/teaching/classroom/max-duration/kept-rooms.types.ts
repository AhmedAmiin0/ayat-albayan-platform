import type { Tables } from '@ab/db';
import type { JoinWindowConfig } from '@ab/schedule';

export type RoomLessonRow = Pick<Tables<'lessons'>, 'id' | 'ends_at' | 'status' | 'room_ended_at'>;

/**
 * Someone inside a lesson room now (entered and not left, as the LiveKit webhook stamped it), with
 * the student of the join link they came by.
 */
export type InsideRow = Pick<Tables<'classroom_participants'>, 'lesson_id' | 'role'> & {
  link: { student_id: string | null } | null;
};

export type Inside = Omit<InsideRow, 'lesson_id'>;

/** A due lesson room's lesson with the people inside its room now. */
export type RoomLesson = RoomLessonRow & { inside: readonly Inside[] };

/** One run's clock and the classroom window, whose close caps how long a room is kept. */
export interface KeepAt {
  now: Date;
  win: JoinWindowConfig;
}

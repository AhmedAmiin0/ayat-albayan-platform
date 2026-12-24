import type { Attendance } from '@ab/catalog';
import type { Tables } from '@ab/db';

/** Someone who came into a lesson's room (entered_at, stamped by the LiveKit webhook). */
export type VisitRow = Pick<Tables<'classroom_participants'>, 'lesson_id' | 'role' | 'left_at'> & {
  link: Pick<Tables<'lesson_join_links'>, 'student_id' | 'sent_for_student_id'> | null;
};

export interface RuledLesson {
  id: string;
  rule?: { counted_on: string } | null;
  /** The last in-place change of its time. */
  time_edited_at?: string | null;
}

/** The group lessons that took place, each with the children its teacher taught there. */
export type HeldSeats = ReadonlyMap<string, readonly string[]>;

export interface ChildrenOf {
  id: string;
  lesson_students: readonly { student_id: string; attendance?: Attendance | null }[];
}

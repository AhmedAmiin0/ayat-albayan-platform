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

/** The ids of the group lessons that took place in their rooms. */
export type HeldSeats = ReadonlySet<string>;

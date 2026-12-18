import type { Tables } from '@ab/db';
import type { JoinWindowConfig } from '@ab/schedule';

export type RoomLessonRow = Pick<Tables<'lessons'>, 'id' | 'ends_at' | 'status' | 'room_ended_at'>;

/** A join link's student: its (lesson, student) row's, or the one a staff send named. */
export type LinkStudents = Pick<Tables<'lesson_join_links'>, 'student_id' | 'sent_for_student_id'>;

type PersonColumns = 'role' | 'user_id' | 'join_link_id' | 'left_at';

/**
 * Someone who reached a lesson room (entered_at, as the LiveKit webhook stamped it), inside now or
 * gone, with their login, their join link and its students.
 */
export type EnteredRow = Pick<Tables<'classroom_participants'>, 'lesson_id' | PersonColumns> & {
  link: LinkStudents | null;
};

export type PersonRow = Omit<EnteredRow, 'lesson_id'>;

/** Someone inside a lesson room now, with the student of the join link they came by. */
export interface Inside {
  role: string;
  link: { student_id: string | null } | null;
}

/** A person as the room knows them: their login, their join link, the student it is for. */
export interface RoomPerson {
  user_id?: string | null;
  join_link_id?: string | null;
  student_id?: string | null;
}

/**
 * A due lesson room's lesson with the people inside its room now, and everyone who reached it
 * before (inside now or gone): only they may come back after the end.
 */
export type RoomLesson = RoomLessonRow & {
  inside: readonly Inside[];
  entered: readonly RoomPerson[];
};

/** One run's clock and the classroom window, whose close caps how long a room is kept. */
export interface KeepAt {
  now: Date;
  win: JoinWindowConfig;
}

/** A rejoin's clock and window, and who asks to come back. */
export interface RejoinAt extends KeepAt {
  who: RoomPerson;
}

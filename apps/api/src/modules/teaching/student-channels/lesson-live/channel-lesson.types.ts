import type { LessonStatus } from '@ab/catalog';

/** A lesson the call window reads (lessons row; room_opened_at widens the window). */
export interface WindowLessonRow {
  id: string;
  starts_at: string;
  ends_at: string;
  room_opened_at: string | null;
}

/** One admitted identity of a lesson room (classroom_participants) and its join link, if any. */
export interface RoomPersonRow {
  role: string;
  user_id: string | null;
  join_link_id: string | null;
  entered_at: string | null;
  left_at: string | null;
  /** The link's own student, or the one a staff send named. */
  link: { student_id: string | null; sent_for_student_id: string | null } | null;
}

/** A lesson whose room may be live now, with everyone it admitted and its students. */
export interface RoomLessonRow {
  id: string;
  starts_at: string;
  ends_at: string;
  status: LessonStatus;
  room_ended_at: string | null;
  people: readonly RoomPersonRow[];
  students: readonly string[];
}

/** Is this room person the viewer's side (the teacher's login, or the family's student)? */
export type InsideTest = (person: RoomPersonRow) => boolean;

/** Past ends_at, may the viewer come back into this lesson's room now (the classroom's rule)? */
export type BackTest = (lesson: RoomLessonRow, now: Date) => boolean;

export interface RunningAt {
  now: Date;
  mine: InsideTest;
  back: BackTest;
}

/** The lessons of one student, the teacher's only when a teacher asks. */
export interface StudentLessons {
  studentId: string;
  teacherId: string | null;
}

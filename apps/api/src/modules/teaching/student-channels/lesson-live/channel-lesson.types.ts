/** A lesson the call window reads (lessons row; room_opened_at widens the window). */
export interface WindowLessonRow {
  id: string;
  starts_at: string;
  ends_at: string;
  room_opened_at: string | null;
}

/** One admitted identity of a lesson room (classroom_participants) and its student link, if any. */
export interface RoomPersonRow {
  role: string;
  user_id: string | null;
  entered_at: string | null;
  left_at: string | null;
  link: { student_id: string | null } | null;
}

/** A lesson whose room may be live now, with everyone it admitted and its students. */
export interface RoomLessonRow {
  id: string;
  starts_at: string;
  ends_at: string;
  room_ended_at: string | null;
  people: readonly RoomPersonRow[];
  students: readonly string[];
}

/** Is this room person the viewer's side (the teacher's login, or the family's student)? */
export type InsideTest = (person: RoomPersonRow) => boolean;

export interface RunningAt {
  now: Date;
  mine: InsideTest;
}

/** The lessons of one student, the teacher's only when a teacher asks. */
export interface StudentLessons {
  studentId: string;
  teacherId: string | null;
}

import type { LessonStatus } from '@ab/catalog';
import type { FamilyStudent } from '@/common/push/family-readers';

/** A student of the lesson, and whether they are already in its room. */
export type AttendStudent = FamilyStudent & { entered: boolean };

/** An upcoming lesson with what each side has answered (docs/76 §5 «Answered»). */
export interface AttendLesson {
  id: string;
  starts_at: string;
  status: LessonStatus;
  /** Several students, or a group course: no family acts on it, so only the teacher is asked. */
  group: boolean;
  teacher: { profile_id: string | null; tz: string } | null;
  teacher_confirmed_at: string | null;
  teacher_entered: boolean;
  /** The family asked to move the lesson, whatever came of it: their answer is in. */
  family_acted: boolean;
  students: readonly AttendStudent[];
}

/** The server's «now» and the lead times, in minutes before the start. */
export interface AttendTiming {
  now: Date;
  askLeadMin: number;
  firstMin: number;
  secondMin: number;
}

export type AttendSlot = 'ask' | 'ring1' | 'ring2';

/** A classroom_participants row of the lesson, with the guest link's student. */
export interface ParticipantRow {
  role: string;
  user_id: string | null;
  entered_at: string | null;
  /** Null while still inside (LiveKit's participant_left, or the room's end, sets it). */
  left_at: string | null;
  /** The guest link: made for the student, or sent for them by staff (sent_for_student_id). */
  link: { student_id: string | null; sent_for_student_id: string | null } | null;
}

/** A lesson_proposals row of the lesson: who asked (any status is an answer). */
export interface ProposalRow {
  requested_by: string;
}

/** LessonAttendRepo's select of one lesson. */
export interface AttendRow {
  id: string;
  starts_at: string;
  status: LessonStatus;
  teacher_confirmed_at: string | null;
  /** Set when staff move the lesson in place (edit_lesson_time). */
  time_edited_at: string | null;
  /** What the lesson counts on; no rule = the package. */
  rule?: { counted_on: string } | null;
  teacher: { profile_id: string | null; tz: string } | null;
  lesson_students: { student: FamilyStudent | null }[];
  participants: ParticipantRow[];
  proposals: ProposalRow[];
}

import type { LessonStatus } from '@ab/catalog';
import type { FamilyStudent } from '@/common/push/family-readers';

/** A student of the lesson, and whether they are already in its room. */
export type AttendStudent = FamilyStudent & { entered: boolean };

/** An upcoming lesson with what each side has answered (docs/76 §5 «Answered»). */
export interface AttendLesson {
  id: string;
  starts_at: string;
  status: LessonStatus;
  /** More than one student: the family cannot act on it, so only the teacher is asked. */
  group: boolean;
  teacher: { profile_id: string | null; tz: string } | null;
  teacher_confirmed_at: string | null;
  teacher_entered: boolean;
  /** A family request to move the lesson is pending: their answer is in. */
  family_request_pending: boolean;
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
  link: { student_id: string | null } | null;
}

/** A lesson_proposals row of the lesson. */
export interface ProposalRow {
  status: string;
  requested_by: string;
}

/** LessonAttendRepo's select of one lesson. */
export interface AttendRow {
  id: string;
  starts_at: string;
  status: LessonStatus;
  teacher_confirmed_at: string | null;
  teacher: { profile_id: string | null; tz: string } | null;
  lesson_students: { student: FamilyStudent | null }[];
  participants: ParticipantRow[];
  proposals: ProposalRow[];
}

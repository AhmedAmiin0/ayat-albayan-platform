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

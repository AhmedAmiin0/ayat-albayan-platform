import type { LessonStatus } from '@ab/catalog';
import type { RingAnswer, RingDirection } from '@ab/shared';
import type { FamilyStudent } from '@/common/push/family-readers';
import type { ParticipantRow } from '@/common/rules/room-inside';
import type { AuthUser } from '@/common/auth/verify-token';

/** A student of the lesson: the family logins to ring, and the code the teacher's screen shows. */
export type RingStudent = FamilyStudent & { code: string | null };

/** The teacher as the ring reads them: who to ring and the name a family's call screen shows. */
interface RingTeacher {
  profile_id: string | null;
  name: string;
  meeting_mode: string | null;
}

/** LessonRingRepo.lessonForRing's select of one lesson. */
export interface RingLessonRow {
  id: string;
  starts_at: string;
  ends_at: string;
  status: LessonStatus;
  room_ended_at: string | null;
  meeting_link: string | null;
  teacher_id: string;
  teacher: RingTeacher | null;
  lesson_students: { student: RingStudent | null }[];
  participants: ParticipantRow[];
}

/** The lesson, both sides, and who has been in its room. */
export type RingLesson = Omit<RingLessonRow, 'lesson_students'> & { students: RingStudent[] };

/** LessonRingRepo's select of a lesson_rings row. */
export interface RingRow {
  id: string;
  lesson_id: string;
  student_id: string;
  direction: string;
  seq: number;
  expires_at: string;
  answer: string | null;
}

/** A lesson_rings row, its direction and answer parsed (the database checks both). */
export type Ring = Omit<RingRow, 'direction' | 'answer'> & {
  direction: RingDirection;
  answer: RingAnswer | null;
};

/** A ring's lesson: its times, and its teacher to ring or name. */
interface RingLessonTimes {
  starts_at: string;
  ends_at: string;
  teacher: RingTeacher | null;
}

/** LessonRingRepo.ringById's select. */
export type FoundRingRow = RingRow & {
  lesson: RingLessonTimes | null;
  student: RingStudent | null;
};

/** The ring with its lesson's times, its teacher and its student. */
export interface RingWithLesson {
  ring: Ring;
  lesson: RingLessonTimes;
  student: RingStudent | null;
}

/** Whom a ring is between: the lesson's teacher and one of its students. */
export interface RingSides {
  teacher: RingTeacher | null;
  student: RingStudent | null;
}

export type RingInsert = Pick<Ring, 'lesson_id' | 'student_id' | 'direction' | 'seq'> & {
  caller_profile_id: string;
};

/** An answer: written only while the ring is unanswered and not past expires_at. */
export interface RingAnswerWrite {
  id: string;
  answer: RingAnswer;
  by: string;
  now: Date;
}

/** The two settings the ring reads. */
export interface RingSwitches {
  lesson_ring_call_enabled: boolean;
  meeting_link_auto: boolean;
}

/** What refusalOf checks (docs/76 §9.3). */
export interface RingFacts {
  direction: RingDirection;
  on: boolean;
  windowOpen: boolean;
  platform: boolean;
  group: boolean;
  hasCallee: boolean;
  calleeInside: boolean;
  /** This pair's rings, by seq. */
  rings: readonly Ring[];
  now: Date;
}

/** factsOf's input: one student of the lesson, rung in one direction. */
export interface FactsInput {
  direction: RingDirection;
  lesson: RingLesson;
  student: RingStudent;
  /** Every ring of the lesson. */
  rings: readonly Ring[];
  switches: RingSwitches;
  now: Date;
}

/** A ring about to start: who rings, and the facts refusalOf weighs but «now». */
export type RingStart = Omit<FactsInput, 'now'> & { actor: AuthUser };

/** A teacher's ring: the lesson and which of its students. */
export interface TeacherRingCall {
  lessonId: string;
  studentId: string;
}

/** A family route's lesson, through the login's own student (:id). */
export interface FamilyLessonCall {
  studentId: string;
  lessonId: string;
}

/** The lesson and the family's student on it, past the gate. */
export interface FamilyRingLesson {
  lesson: RingLesson;
  student: RingStudent;
}

export interface RingAnswerCall {
  ringId: string;
  answer: RingAnswer;
}

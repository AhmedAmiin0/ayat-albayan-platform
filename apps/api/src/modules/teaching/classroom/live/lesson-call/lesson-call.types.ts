import type { LessonStatus } from '@ab/catalog';
import type { AcademyMeetingSwitches, JoinWindowConfig, LessonCallDirection } from '@ab/schedule';
import type { FamilyStudent } from '@/common/push/family-readers';

/** The lesson's teacher as the call shows them: their login and display name. */
export interface CallTeacher {
  profile_id: string | null;
  display_name_ar: string;
}

/** The lesson a ring is about, as the gate and the push read it. */
export interface CallLesson {
  id: string;
  starts_at: string;
  ends_at: string;
  status: LessonStatus;
  room_opened_at: string | null;
  room_ended_at: string | null;
  teacher: CallTeacher | null;
  /** Booked as a trial package: the call's chip says so. */
  trial: boolean;
  /** Its schedule rule's package: a trial follows its own academy switch (lessonAcademyDefault). */
  package: string | null;
  /** teachers.meeting_mode; null follows the academy's default. */
  meeting_mode: string | null;
  /** The link its family gets when it is held elsewhere (familyLessonLink). */
  meeting_link: string | null;
}

/** Who rings whom, resolved from the caller's login (LessonCallAccess). */
export interface CallSide {
  lesson: CallLesson;
  student: FamilyStudent;
  direction: LessonCallDirection;
  callerProfileId: string;
}

/** The side a ring calls: the student (with their family logins) or the lesson's teacher. */
export interface Callee {
  direction: LessonCallDirection;
  student: FamilyStudent | null;
  teacher: CallTeacher | null;
}

/** A classroom_participants row: who it is, and the student of the guest link they came by. */
export interface RoomPerson {
  role: string;
  user_id: string | null;
  link: { student_id: string | null; sent_for_student_id: string | null } | null;
}

/** What the gate weighs besides the lesson (docs/79 §2): the server's own clock and settings. */
export interface GateFacts {
  enabled: boolean;
  now: Date;
  joinWindow: JoinWindowConfig;
  calleeInRoom: boolean;
  used: number;
  max: number;
  /** The defaults of a teacher whose meeting_mode is null, trials apart (lessonAcademyDefault). */
  academy: AcademyMeetingSwitches;
}

/** The row a press inserts; seq is the day's next number (the unique day key refuses a race). */
export interface NewRing {
  lesson_id: string;
  student_id: string;
  direction: LessonCallDirection;
  caller_profile_id: string;
  academy_day: string;
  seq: number;
  decline_token_hash: string;
  ends_at: string;
}

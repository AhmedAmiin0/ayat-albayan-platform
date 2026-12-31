import {
  heldOnMeet,
  isClosedLesson,
  lessonAcademyDefault,
  lessonCallGate,
  meetingModeOf,
  type LessonCallRefusal,
} from '@ab/schedule';
import { familyReaders, type FamilyStudent } from '@/common/push/family-readers';
import { ar } from '@/common/infra/i18n/server-text';
import type { RingRow } from '@/modules/teaching/classroom/live/lesson-call/store/ring-row.schemas';
import type { Callee, CallLesson, CallSide, GateFacts, RoomPerson } from './lesson-call.types';

// The pure rules of ring to join (docs/79 §2): the gate, the two sides, who is rung.

/**
 * Only a lesson held in our room is rung: Answer opens that room. A closed lesson (cancelled,
 * moved, ended) reads as ended for everyone: no ring, whatever the window says. Then the shared
 * gate decides, in its own order.
 */
export function callRefusal(lesson: CallLesson, facts: GateFacts): LessonCallRefusal | null {
  const closedAt = isClosedLesson(lesson.status) ? facts.now.toISOString() : null;
  const ended = { ...lesson, room_ended_at: lesson.room_ended_at ?? closedAt };
  const onMeet = heldOnMeet(
    meetingModeOf(lesson.meeting_mode),
    lesson.meeting_link,
    lessonAcademyDefault(lesson.package, facts.academy),
  );
  return lessonCallGate({ ...facts, enabled: facts.enabled && !onMeet, lesson: ended });
}

export const calleeOfSide = (side: CallSide): Callee => ({
  direction: side.direction,
  student: side.student,
  teacher: side.lesson.teacher,
});

export const calleeOfRing = (ring: RingRow): Callee => ({
  direction: ring.direction,
  student: ring.student,
  teacher: ring.lesson?.teacher ?? null,
});

/** A guest link made for the student, or one staff sent for them. */
const linkStudent = (p: RoomPerson): string | null =>
  p.link?.student_id ?? p.link?.sent_for_student_id ?? null;

/** The student's own login and the guardian's; a missing one never matches (user_id is set). */
const loginsOf = (s: FamilyStudent): (string | null | undefined)[] => [
  s.profile_id,
  s.guardian?.profile_id,
];

const isStudentOf = (s: FamilyStudent | null, p: RoomPerson): boolean =>
  s !== null &&
  ((p.user_id !== null && loginsOf(s).includes(p.user_id)) || linkStudent(p) === s.id);

const CALLEE_IS: Record<Callee['direction'], (c: Callee, p: RoomPerson) => boolean> = {
  to_student: (c, p) => isStudentOf(c.student, p),
  to_teacher: (_c, p) => p.role === 'teacher',
};

/** Someone who answers the ring by coming in: the student's side, or the teacher. */
export const isCalleeSide = (c: Callee, p: RoomPerson): boolean => CALLEE_IS[c.direction](c, p);

/** The login that rang: their leaving ends the ring. */
export const isCallerSide = (ring: RingRow, p: RoomPerson): boolean =>
  p.user_id === ring.caller_profile_id;

export const calleeInRoom = (c: Callee, inside: readonly RoomPerson[]): boolean =>
  inside.some((p) => isCalleeSide(c, p));

const CALLEE_LOGINS: Record<Callee['direction'], (c: Callee) => string[]> = {
  to_student: (c) => (c.student ? familyReaders([c.student]).map((r) => r.profileId) : []),
  to_teacher: (c) => (c.teacher?.profile_id ? [c.teacher.profile_id] : []),
};

/** Every login whose phones ring: the student and the guardian, or the teacher (docs/79 §2). */
export const calleeProfiles = (c: Callee): string[] => CALLEE_LOGINS[c.direction](c);

const CALLER_NAME: Record<Callee['direction'], (c: Callee) => string | undefined> = {
  to_student: (c) => c.teacher?.display_name_ar,
  to_teacher: (c) => c.student?.name,
};

/** The name on the call screen: the teacher who rings the student, or the student who rings. */
export const callerName = (c: Callee): string =>
  CALLER_NAME[c.direction](c) || ar.lessonCall.academy;

/** The chip's lesson type (ar.json lessonCall.type). */
export const lessonLabel = (lesson: CallLesson): string =>
  ar.lessonCall.type[lesson.trial ? 'trial' : 'regular'];

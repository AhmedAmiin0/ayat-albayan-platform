import type { LessonStatus } from '@ab/catalog';
import { heldOnMeet, meetingModeOf, OPEN_LESSON_STATUSES } from '@ab/schedule';
import {
  ringDirectionSchema,
  ringRefusalSchema,
  type RingDirection,
  type RingRefusal,
  type RingStatus,
} from '@ab/shared';
import { z } from 'zod';
import { familyReaders } from '@/common/push/family-readers';
import { isStudentIn, stillInside, type ParticipantRow } from '@/common/rules/room-inside';
import type {
  FactsInput,
  Ring,
  RingFacts,
  RingLesson,
  RingSides,
  RingStudent,
  RingWithLesson,
} from './lesson-ring.types';

// The ring from inside the lesson (docs/76 §9): who may ring whom, when, and how often.

/** Two rings per student and direction in one lesson; the table's unique key holds it too. */
const RING_LIMIT = 2;

const OPEN: readonly LessonStatus[] = OPEN_LESSON_STATUSES;

type WindowLesson = Pick<RingLesson, 'starts_at' | 'ends_at' | 'status' | 'room_ended_at'>;

/** The lesson's own time, still open, its room not ended; an opened room plays no part. */
export function ringWindowOpen(lesson: WindowLesson, now: Date): boolean {
  const at = now.getTime();
  const inTime = Date.parse(lesson.starts_at) <= at && at < Date.parse(lesson.ends_at);
  return inTime && OPEN.includes(lesson.status) && lesson.room_ended_at === null;
}

export const statusOf = (ring: Pick<Ring, 'answer' | 'expires_at'>, now: Date): RingStatus =>
  ring.answer ?? (now.getTime() < Date.parse(ring.expires_at) ? 'ringing' : 'missed');

export const leftOf = (rings: readonly Ring[]): number => Math.max(0, RING_LIMIT - rings.length);

const isLogin = (p: ParticipantRow, profileId: string | null): boolean =>
  p.user_id !== null && p.user_id === profileId;

export const teacherInside = (
  profileId: string | null,
  participants: readonly ParticipantRow[],
): boolean => participants.some((p) => isLogin(p, profileId) && stillInside(p));

const teacherLogin = (sides: RingSides): string[] =>
  sides.teacher?.profile_id ? [sides.teacher.profile_id] : [];

const familyLogins = (sides: RingSides): string[] =>
  familyReaders(sides.student ? [sides.student] : []).map((reader) => reader.profileId);

const CALLEES: Record<RingDirection, (sides: RingSides) => string[]> = {
  teacher_to_family: familyLogins,
  family_to_teacher: teacherLogin,
};

/** The logins a ring reaches: the student's family, or the lesson's teacher. */
export const calleesOf = (direction: RingDirection, sides: RingSides): string[] =>
  CALLEES[direction](sides);

/** Only the rung side reads or answers a ring. */
export const isCallee = (found: RingWithLesson, profileId: string): boolean =>
  calleesOf(found.ring.direction, { teacher: found.lesson.teacher, student: found.student })
    .includes(profileId);

const INSIDE: Record<RingDirection, (lesson: RingLesson, student: RingStudent) => boolean> = {
  teacher_to_family: (lesson, student) =>
    lesson.participants.filter(stillInside).some((p) => isStudentIn(student, p)),
  family_to_teacher: (lesson) =>
    teacherInside(lesson.teacher?.profile_id ?? null, lesson.participants),
};

const ringingNow = (facts: RingFacts): boolean =>
  facts.rings.some((ring) => statusOf(ring, facts.now) === 'ringing');

const REFUSES: Record<RingRefusal, (facts: RingFacts) => boolean> = {
  ring_off: (facts) => !facts.on,
  outside_window: (facts) => !facts.windowOpen,
  not_platform: (facts) => !facts.platform,
  group_lesson: (facts) => facts.group,
  no_callee: (facts) => !facts.hasCallee,
  callee_in_room: (facts) => facts.calleeInside,
  already_ringing: ringingNow,
  ring_limit: (facts) => facts.rings.length >= RING_LIMIT,
};

/** docs/76 §9.3: the teacher rings one student, so a group lesson refuses only the family. */
const ORDER = z
  .record(ringDirectionSchema, z.array(ringRefusalSchema).readonly())
  .readonly()
  .decode({
    teacher_to_family: [
      ...(['ring_off', 'outside_window', 'not_platform', 'no_callee'] as const),
      ...(['callee_in_room', 'already_ringing', 'ring_limit'] as const),
    ],
    family_to_teacher: [
      ...(['ring_off', 'outside_window', 'not_platform', 'group_lesson', 'no_callee'] as const),
      ...(['callee_in_room', 'already_ringing', 'ring_limit'] as const),
    ],
  });

/** The first refusal in the direction's order, or null when the ring may go. */
export const refusalOf = (facts: RingFacts): RingRefusal | null =>
  ORDER[facts.direction].find((refusal) => REFUSES[refusal](facts)) ?? null;

const bySeq = (a: Ring, b: Ring): number => a.seq - b.seq;

/** Everything refusalOf weighs for one student and direction, read once from the lesson. */
export function factsOf(input: FactsInput): RingFacts {
  const { direction, lesson, student, switches } = input;
  const mode = meetingModeOf(lesson.teacher?.meeting_mode);
  const pair = input.rings.filter((r) => r.student_id === student.id && r.direction === direction);
  return {
    direction,
    on: switches.lesson_ring_call_enabled,
    windowOpen: ringWindowOpen(lesson, input.now),
    platform: !heldOnMeet(mode, lesson.meeting_link, switches.meeting_link_auto),
    group: lesson.students.length > 1,
    hasCallee: calleesOf(direction, { teacher: lesson.teacher, student }).length > 0,
    calleeInside: INSIDE[direction](lesson, student),
    rings: pair.toSorted(bySeq),
    now: input.now,
  };
}

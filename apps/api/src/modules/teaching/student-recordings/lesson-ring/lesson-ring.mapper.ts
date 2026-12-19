import {
  ringAnswerSchema,
  ringDirectionSchema,
  type RingCall,
  type RingCallee,
  type RingDirection,
  type RingState,
  type RingView,
} from '@ab/shared';
import { leftOf, refusalOf, statusOf } from './lesson-ring.rules';
import type {
  FoundRingRow,
  Ring,
  RingFacts,
  RingLesson,
  RingLessonRow,
  RingRow,
  RingSides,
  RingStudent,
  RingWithLesson,
} from './lesson-ring.types';

// LessonRingRepo's rows → the ring contracts (packages/shared lesson-ring.schemas.ts).

const present = (link: { student: RingStudent | null }): RingStudent[] =>
  link.student ? [link.student] : [];

export function lessonOf(row: RingLessonRow): RingLesson {
  const { lesson_students: links, ...lesson } = row;
  return { ...lesson, students: links.flatMap(present) };
}

const answerOf = ringAnswerSchema.nullable();

export const ringOf = (row: RingRow): Ring => ({
  ...row,
  direction: ringDirectionSchema.parse(row.direction),
  answer: answerOf.parse(row.answer),
});

export function foundOf(row: FoundRingRow): RingWithLesson | null {
  const { lesson, student, ...ring } = row;
  return lesson ? { ring: ringOf(ring), lesson, student } : null;
}

export const viewOf = (ring: Ring, now: Date): RingView => ({
  id: ring.id,
  status: statusOf(ring, now),
  expires_at: ring.expires_at,
});

/** The student on the teacher side, the teacher on the family side (code null there). */
type CalleeName = Pick<RingCallee, 'student_id' | 'name' | 'code'>;

/** A callee's rings left, its last ring and why it may not be rung now. */
export function calleeOf(who: CalleeName, facts: RingFacts): RingCallee {
  const last = facts.rings.at(-1);
  return {
    ...who,
    left: leftOf(facts.rings),
    last: last ? viewOf(last, facts.now) : null,
    refusal: refusalOf(facts),
  };
}

/** The window's edges ride along: the client reads the state again at each. */
export const stateOf = (lesson: RingLesson, callees: RingCallee[], now: Date): RingState => ({
  server_now: now.toISOString(),
  starts_at: lesson.starts_at,
  ends_at: lesson.ends_at,
  callees,
});

const CALLER: Record<RingDirection, (sides: RingSides) => string> = {
  teacher_to_family: (sides) => sides.teacher?.name ?? '',
  family_to_teacher: (sides) => sides.student?.name ?? '',
};

/** The name the call screen and the push show: whoever rang. */
export const callerNameOf = (direction: RingDirection, sides: RingSides): string =>
  CALLER[direction](sides);

/** The student's code helps the teacher tell students apart; a family knows its own child. */
const CODE: Record<RingDirection, (student: RingStudent | null) => string | null> = {
  teacher_to_family: () => null,
  family_to_teacher: (student) => student?.code ?? null,
};

export function callOf(found: RingWithLesson, now: Date): RingCall {
  const { ring, lesson, student } = found;
  return {
    id: ring.id,
    lesson_id: ring.lesson_id,
    student_id: ring.student_id,
    direction: ring.direction,
    caller_name: callerNameOf(ring.direction, { teacher: lesson.teacher, student }),
    student_code: CODE[ring.direction](student),
    starts_at: lesson.starts_at,
    ends_at: lesson.ends_at,
    status: statusOf(ring, now),
    expires_at: ring.expires_at,
    server_now: now.toISOString(),
  };
}

import { type Attendance, attendanceSchema, type LessonStatus } from '@ab/catalog';
import {
  countsOnPackage,
  isChargeable,
  LESSON_EVENT_TARGET,
  statusRouteEventSchema,
  type StatusRouteEvent,
} from '@ab/schedule';
import { z } from 'zod';
import type { LessonChange } from '@/modules/teaching/scheduling/change-set';
import { settledWith, type ToldLesson, toldChildren, untoldIds } from './told-children';

/** Attendance recorded by each outcome event (docs/10 route 7). */
export const ATTENDANCE = z.record(statusRouteEventSchema, attendanceSchema).readonly().decode({
  complete: 'on_time',
  mark_late: 'late',
  mark_no_show: 'absent',
  excuse: 'excused',
});

export type OutcomeInput = {
  lesson: {
    id: string;
    status: LessonStatus;
    starts_at: string;
    /** What it counts on: a lesson of a group course charges no package. */
    rule?: { counted_on?: string } | null;
    /** Read for the children whose own report was sent while the lesson is open (told-children). */
    lesson_students?: ToldLesson['lesson_students'];
  };
  /** The lesson's own new status (applyLessonEvent of the lesson-wide event). */
  to: LessonStatus;
  event: StatusRouteEvent;
  /** Per-student events in a group / sibling lesson; the others follow `event` (R-STU-04). */
  students?: readonly { studentId: string; event: StatusRouteEvent }[];
  now: Date;
  /** settings.late_cancel_hours; null = OFF. */
  lateCancelHours: number | null;
};

/**
 * What a lesson-wide outcome says of every student on it. In a group course it says nothing: each
 * child has a report of their own, and an outcome must not write over the one already sent.
 */
export const attendanceOfAll = (rule: OutcomeInput['lesson']['rule'], attendance: Attendance) =>
  countsOnPackage(rule) ? { attendance } : {};

/**
 * The change set entry of an attendance outcome (R-SCH-03, R-SCH-07): the lesson moves to `to`,
 * every student gets the event's attendance and chargeable, and a student with their own event
 * (one sibling absent or excused) gets that one's attendance and chargeable instead. A child whose
 * own report was sent keeps what it says.
 */
export function outcomeChange(input: OutcomeInput): LessonChange {
  return toldChildren(input.lesson).length > 0 ? besideTheTold(input) : ofEverybody(input);
}

const chargeOf = (input: OutcomeInput) => (status: LessonStatus) =>
  countsOnPackage(input.lesson.rule) &&
  isChargeable({
    status,
    startsAt: new Date(input.lesson.starts_at),
    at: input.now,
    lateCancelHours: input.lateCancelHours,
  });

const studentOutcome = (input: OutcomeInput, studentId: string, event: StatusRouteEvent) => ({
  student_id: studentId,
  attendance: ATTENDANCE[event],
  chargeable: chargeOf(input)(LESSON_EVENT_TARGET[event]),
});

/** Names each child without a sent report; the lesson follows all of them, as after a report. */
function besideTheTold(input: OutcomeInput): LessonChange {
  const own = new Map(input.students?.map((s) => [s.studentId, s.event]));
  const { id, status } = input.lesson;
  return {
    id,
    from_status: status,
    to_status: settledWith(input.to, input.lesson),
    students: untoldIds(input.lesson).map((studentId) =>
      studentOutcome(input, studentId, own.get(studentId) ?? input.event),
    ),
  };
}

function ofEverybody(input: OutcomeInput): LessonChange {
  const students = (input.students ?? []).map((s) => studentOutcome(input, s.studentId, s.event));
  return {
    id: input.lesson.id,
    from_status: input.lesson.status,
    to_status: input.to,
    ...attendanceOfAll(input.lesson.rule, ATTENDANCE[input.event]),
    chargeable: chargeOf(input)(input.to),
    ...(students.length > 0 ? { students } : {}),
  };
}

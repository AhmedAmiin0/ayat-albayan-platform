import { outcomeWhenDue, type OutcomeClock, type OutcomeDecision } from './lesson-outcome';
import type { RoomVisitor, SeatLesson } from './seat-outcome.types';

const isTeacher = (v: RoomVisitor): boolean => v.role === 'teacher';

/** By the child's own join link; a parent who only watches is not the child. */
const childOf = (v: RoomVisitor): string[] =>
  v.role === 'guest' && v.studentId !== null ? [v.studentId] : [];

/**
 * The children of a group lesson who came into the room, each once; none without the teacher. The
 * lesson took place when there is one.
 */
export const childrenTaught = (visitors: readonly RoomVisitor[]): string[] =>
  visitors.some(isTeacher) ? [...new Set(visitors.flatMap(childOf))] : [];

/**
 * Nobody is asked to confirm a group, so the reminder says nothing about it: what was not seen in
 * the room waits for the group report instead of becoming a no-show for every child.
 */
export function decideSeatOutcome(lesson: SeatLesson, clock: OutcomeClock): OutcomeDecision {
  return outcomeWhenDue(lesson, clock, () => (lesson.held ? 'completed' : 'unresolved'));
}

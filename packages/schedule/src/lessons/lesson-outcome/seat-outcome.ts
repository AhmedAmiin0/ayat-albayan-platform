import { outcomeWhenDue, type OutcomeClock, type OutcomeDecision } from './lesson-outcome';
import type { RoomVisitor, SeatLesson } from './seat-outcome.types';

const isTeacher = (v: RoomVisitor): boolean => v.role === 'teacher';

/** By the child's own join link; a parent who only watches is not the child. */
const isChild = (v: RoomVisitor): boolean => v.role === 'guest' && v.studentId !== null;

/** Whether a group lesson took place: its teacher and at least one child came into the room. */
export const wasHeld = (visitors: readonly RoomVisitor[]): boolean =>
  visitors.some(isTeacher) && visitors.some(isChild);

/**
 * Nobody is asked to confirm a group, so the reminder says nothing about it: what was not seen in
 * the room waits for the group report instead of becoming a no-show for every child.
 */
export function decideSeatOutcome(lesson: SeatLesson, clock: OutcomeClock): OutcomeDecision {
  return outcomeWhenDue(lesson, clock, () => (lesson.held ? 'completed' : 'unresolved'));
}

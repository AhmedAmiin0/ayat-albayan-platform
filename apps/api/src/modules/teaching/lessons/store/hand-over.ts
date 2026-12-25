import type { LessonStatus } from '@ab/catalog';

interface Held {
  starts_at: string;
  teacher_id: string;
  stand_in_for?: string | null;
}

/** What took a closed lesson's place: none or one row. */
interface Followed extends Held {
  status: LessonStatus;
  moved_to?: readonly Held[];
}

const standsIn = (lesson: Held): boolean => (lesson.stand_in_for ?? null) !== null;

/**
 * The same hour and another teacher, one of the two a stand-in: nothing moved, whoever reads it
 * (docs/81-hr.md §5.7). Between two teachers without a stand-in it stays a move, as before.
 */
export const isHandOver = (from: Held, to: Held): boolean =>
  Date.parse(from.starts_at) === Date.parse(to.starts_at) &&
  from.teacher_id !== to.teacher_id &&
  [from, to].some(standsIn);

/** A closed lesson that somebody else holds at its own hour. */
export const givenToStandIn = (lesson: Followed): boolean =>
  lesson.status === 'rescheduled' &&
  (lesson.moved_to ?? []).some((next) => isHandOver(lesson, next));

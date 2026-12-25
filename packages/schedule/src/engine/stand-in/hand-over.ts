import type { LessonStatus } from '@ab/catalog';

interface Held {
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
 * Another teacher, one of the two a stand-in: nothing moved, whoever reads it (docs/81-hr.md §5.7).
 * The hour does not count, because a stand-in's lesson may be corrected in place afterwards.
 * Between two teachers without a stand-in it stays a move, as before.
 */
export const isHandOver = (from: Held, to: Held): boolean =>
  from.teacher_id !== to.teacher_id && [from, to].some(standsIn);

/** A closed lesson that somebody else holds. */
export const givenToStandIn = (lesson: Followed): boolean =>
  lesson.status === 'rescheduled' &&
  (lesson.moved_to ?? []).some((next) => isHandOver(lesson, next));

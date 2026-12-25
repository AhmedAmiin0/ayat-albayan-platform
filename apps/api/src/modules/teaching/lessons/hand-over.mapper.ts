import type { LessonView } from '@ab/schedule';
import type { Role } from '@/common/auth/verify-token';
import { givenToStandIn } from './store/hand-over';
import type { LessonRow } from './store/lesson-row';

type Closed = Pick<LessonView, 'cancel_reason' | 'given_to_stand_in'>;

/** A teacher reads that somebody else holds the lesson, never why (docs/81-hr.md §5.7). */
export function closedAs(row: LessonRow, role: Role | null): Closed {
  if (!givenToStandIn(row)) return { cancel_reason: row.cancel_reason };
  return {
    cancel_reason: role === 'teacher' ? null : row.cancel_reason,
    given_to_stand_in: true,
  };
}

/** Whose lesson a stand-in holds (docs/81-hr.md §5.4), null for a lesson with its own teacher. */
export const regularOf = (
  row: LessonRow,
  teachers: ReadonlyMap<string, LessonView['teacher']> | undefined,
): LessonView['regular_teacher'] => teachers?.get(row.stand_in_for ?? '') ?? null;

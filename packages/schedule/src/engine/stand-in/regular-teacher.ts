import { spansOverlap } from '../conflicts/conflicts';
import type { LessonHolders, StandInRow, StandInTeacher } from './stand-in.types';

/** The teacher whose lesson it is: kept while a stand-in holds it, else the present one. */
export const isRegularTeacher = (
  teacher: { id: string },
  { regular_teacher_id, teacher_id }: LessonHolders,
): boolean => teacher.id === (regular_teacher_id ?? teacher_id);

/**
 * A stand-in holds the lesson and the teacher it belongs to is still away at its hour: it goes
 * back only once that leave is changed, or the hour would be booked inside days off.
 */
export const isRegularAway = (
  { regular_teacher_id, hours }: Pick<StandInRow, 'regular_teacher_id' | 'hours'>,
  teachers: readonly Pick<StandInTeacher, 'id' | 'time_off'>[],
): boolean =>
  teachers
    .filter(({ id }) => id === regular_teacher_id)
    .flatMap(({ time_off }) => time_off)
    .some(({ start, end }) =>
      hours.some((hour) => spansOverlap(hour, { starts_at: start, ends_at: end })),
    );

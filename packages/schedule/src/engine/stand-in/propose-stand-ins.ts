import { rankStandIns } from './rank-stand-ins';
import type { ProposedStandIn, StandInRow, StandInTeacher } from './stand-in.types';

interface Walk {
  /** The teachers with the rows already given to them counted as their lessons. */
  teachers: readonly StandInTeacher[];
  answers: readonly ProposedStandIn[];
}

const byNextLesson = (a: StandInRow, b: StandInRow): number =>
  a.hours[0].starts_at.getTime() - b.hours[0].starts_at.getTime() || a.id.localeCompare(b.id);

const holdFor =
  (row: StandInRow, teacherId: string | undefined) =>
  (teacher: StandInTeacher): StandInTeacher =>
    teacher.id === teacherId
      ? {
          ...teacher,
          lessons: [...teacher.lessons, ...row.hours.map((hour) => ({ id: row.id, ...hour }))],
        }
      : teacher;

/**
 * One proposal a row, walked by the time of its next lesson. A teacher proposed for one row is
 * taken at its hours for the rows after it, so accepting every proposal books nobody twice.
 */
export function proposeStandIns(
  rows: readonly StandInRow[],
  teachers: readonly StandInTeacher[],
  tz: string,
): ProposedStandIn[] {
  const start: Walk = { teachers, answers: [] };
  const walk = [...rows].sort(byNextLesson).reduce<Walk>((sofar, row) => {
    const [proposed = null] = rankStandIns(row, sofar.teachers, tz);
    return {
      teachers: sofar.teachers.map(holdFor(row, proposed?.teacher_id)),
      answers: [...sofar.answers, { row_id: row.id, proposed }],
    };
  }, start);
  return [...walk.answers];
}

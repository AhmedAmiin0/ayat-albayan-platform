import { localDateIn } from '@ab/time';
import type { RankedStandIn, StandInRow, StandInTeacher } from './stand-in.types';
import { whoFits } from './who-fits';

interface Ranked {
  name: string;
  row: RankedStandIn;
}

const isOverMax = ({ max_students, students_count }: StandInTeacher): boolean =>
  max_students !== null && students_count >= max_students;

function rankedOf(teacher: StandInTeacher, row: StandInRow, tz: string): Ranked {
  const asked = new Set(row.hours.map((hour) => localDateIn(hour.starts_at, tz)));
  const ranked = {
    teacher_id: teacher.id,
    taught_before: row.students.some((s) => teacher.taught_student_ids.includes(s.id)),
    lessons_that_day: teacher.lessons.filter((l) => asked.has(localDateIn(l.starts_at, tz))).length,
    over_max: isOverMax(teacher),
  };
  return { name: teacher.name, row: ranked };
}

const byOrder = (a: Ranked, b: Ranked): number =>
  Number(b.row.taught_before) - Number(a.row.taught_before) ||
  a.row.lessons_that_day - b.row.lessons_that_day ||
  a.name.localeCompare(b.name, 'ar') ||
  a.row.teacher_id.localeCompare(b.row.teacher_id);

/**
 * Everyone who fits the row, best first (docs/81 §5.5): taught one of its students before, then
 * fewer lessons on the days it asks for, then the name. `tz` is the academy's zone: it decides
 * which day a lesson falls on.
 */
export const rankStandIns = (
  row: StandInRow,
  teachers: readonly StandInTeacher[],
  tz: string,
): RankedStandIn[] =>
  whoFits(row, teachers)
    .map((teacher) => rankedOf(teacher, row, tz))
    .sort(byOrder)
    .map((ranked) => ranked.row);

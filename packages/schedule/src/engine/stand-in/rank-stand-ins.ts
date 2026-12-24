import { localDateIn, weekStart } from '@ab/time';
import { isRegularTeacher } from './regular-teacher';
import type { RankedStandIn, StandInRow, StandInTeacher } from './stand-in.types';
import { whoFits } from './who-fits';

interface Ranked {
  name: string;
  row: RankedStandIn;
}

const isOverMax = ({ max_students, students_count }: StandInTeacher): boolean =>
  max_students !== null && students_count >= max_students;

function rankedOf(teacher: StandInTeacher, row: StandInRow, tz: string): Ranked {
  const is_regular = isRegularTeacher(teacher, row);
  const asked = row.hours.map((hour) => localDateIn(hour.starts_at, tz));
  const lessonDays = teacher.lessons.map((lesson) => localDateIn(lesson.starts_at, tz));
  const askedWeeks = asked.map(weekStart);
  const ranked = {
    teacher_id: teacher.id,
    is_regular,
    taught_before: row.students.some((s) => teacher.taught_student_ids.includes(s.id)),
    lessons_that_day: lessonDays.filter((day) => asked.includes(day)).length,
    lessons_that_week: lessonDays.filter((day) => askedWeeks.includes(weekStart(day))).length,
    over_max: !is_regular && isOverMax(teacher),
  };
  return { name: teacher.name, row: ranked };
}

const byOrder = (a: Ranked, b: Ranked): number =>
  Number(b.row.is_regular) - Number(a.row.is_regular) ||
  Number(b.row.taught_before) - Number(a.row.taught_before) ||
  a.row.lessons_that_day - b.row.lessons_that_day ||
  a.name.localeCompare(b.name, 'ar') ||
  a.row.teacher_id.localeCompare(b.row.teacher_id);

/**
 * Everyone who fits the row, best first (docs/81 §5.5): the regular teacher, then who taught one
 * of its students before, then fewer lessons on the days it asks for, then the name. `tz` is the
 * academy's zone: it decides which day and week a lesson falls on.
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

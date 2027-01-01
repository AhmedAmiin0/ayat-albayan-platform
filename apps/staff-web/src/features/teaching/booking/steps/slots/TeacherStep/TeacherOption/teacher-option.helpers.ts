import type { BookingTeacherOption } from '@ab/schedule';
import { t, tzCity } from '@ab/web-kit';

type Load = Pick<BookingTeacherOption, 'students_count' | 'max_students'>;

const isFull = ({ students_count, max_students }: Load): boolean =>
  max_students !== null && students_count >= max_students;

/** The count alone when the teacher has no maximum. */
export function teacherLoad(load: Load): string {
  const n = String(load.students_count);
  const words =
    load.max_students === null
      ? t.booking.teacherStudents.replace('{n}', n)
      : t.booking.teacherLoad.replace('{n}', n).replace('{max}', String(load.max_students));
  return isFull(load) ? `${words} · ${t.booking.atCapacity}` : words;
}

/** Gender · programs · city. */
export const teacherFacts = ({ gender, programs, tz }: BookingTeacherOption): string =>
  [
    t.teachers.genderLabel[gender],
    programs.map((program) => t.enums.program[program]).join(t.common.listSeparator),
    tzCity(tz) ?? tz,
  ].join(t.common.listSeparator);

import { teacherWithTag } from '@ab/client-core';
import { GENDERS, PROGRAMS, type Gender } from '@ab/catalog';
import { teacherName, type BookingTeacherOption } from '@ab/schedule';
import { locale, t } from '@ab/mobile-kit';
import type { TeacherFilter } from './TeacherStep.types';

type GenderPill = Gender | 'any';

export const programPills = () => PROGRAMS.map((p) => ({ value: p, label: t.enums.program[p] }));

export const genderPills = (): { value: GenderPill; label: string }[] => [
  { value: 'any', label: t.booking.genderAny },
  ...GENDERS.map((g) => ({ value: g, label: t.teachers.genderLabel[g] })),
];

export const genderFilter = (pill: GenderPill): Pick<TeacherFilter, 'gender'> => ({
  gender: pill === 'any' ? null : pill,
});

export function teacherLoad(
  o: Pick<BookingTeacherOption, 'students_count' | 'max_students'>,
): string {
  const n = String(o.students_count);
  return o.max_students === null
    ? t.booking.teacherStudents.replace('{n}', n)
    : t.booking.teacherLoad.replace('{n}', n).replace('{max}', String(o.max_students));
}

/** One teacher's row; the man who teaches her today says so beside his name (R-OPEN). */
export function teacherRow(card: BookingTeacherOption) {
  return {
    title: teacherWithTag({ name: teacherName(card, locale), card, words: t.genderRule }),
    subtitle: card.has_availability ? teacherLoad(card) : t.booking.noAvailabilityWhy,
  };
}

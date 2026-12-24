import type { BookingTeacherOption } from '@ab/schedule';
import { maryam } from './fixtures';

// GET /booking/teachers as it answers for a girl (R-OPEN); invented rows.

const isGirls = (path: string) => /student(Id|Gender)=/.test(path);

export const omar: BookingTeacherOption = {
  ...maryam,
  id: '99999999-9999-4999-8999-999999999999',
  display_name_ar: 'عمر المعلم',
  gender: 'male',
};

/** The girl's own list for a request that names her, everybody for one that doesn't. */
export const listsFor =
  (hers: readonly BookingTeacherOption[], everybody = [maryam, omar]) =>
  (path: string): readonly BookingTeacherOption[] =>
    isGirls(path) ? hers : everybody;

export const onlyWomen = [{ ...maryam, girl_list: 'women_only' as const }];

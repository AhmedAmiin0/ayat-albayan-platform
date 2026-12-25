import type { BookingTeacherOption } from '@ab/schedule';
import { maryam, slotsAnswer } from './fixtures';

// GET /booking/teachers and /booking/slots as they answer for a girl (R-OPEN); invented rows.

const isGirls = (path: string) => /student(Id|Gender)=/.test(path);

export const omar: BookingTeacherOption = {
  ...maryam,
  id: '99999999-9999-4999-8999-999999999999',
  display_name_ar: 'عمر المعلم',
  gender: 'male',
};

/** The girl's own list for a request that names her, else everybody; no teacher has a free time. */
export const listsFor =
  (hers: readonly BookingTeacherOption[], everybody = [maryam, omar]) =>
  (path: string) => {
    if (path.startsWith('/booking/slots')) return slotsAnswer([]);
    return isGirls(path) ? hers : everybody;
  };

export const onlyWomen = [{ ...maryam, girl_list: 'women_only' as const }];

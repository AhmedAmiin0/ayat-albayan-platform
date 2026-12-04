import { teacherName } from '@ab/schedule';
import { RIYADH_TZ } from '@ab/time';
import { t, locale } from '@ab/mobile-kit';

interface HeaderTeacher {
  display_name_ar: string;
  display_name_en?: string | null;
  tz?: string | null;
}

/** Until the teacher loads, the screen's own title and Riyadh's zone stand in. */
export function teacherHeader(teacher: HeaderTeacher | undefined) {
  if (!teacher) return { title: t.calendar.teacherCalendar, teacherTz: RIYADH_TZ };
  return { title: teacherName(teacher, locale), teacherTz: teacher.tz ?? RIYADH_TZ };
}

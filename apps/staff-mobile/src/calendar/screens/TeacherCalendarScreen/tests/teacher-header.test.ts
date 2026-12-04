import { teacherName } from '@ab/schedule';
import { RIYADH_TZ } from '@ab/time';
import { t, locale } from '@ab/mobile-kit';
import { teacherHeader } from '@/calendar/screens/TeacherCalendarScreen/teacher-header';

test('teacherHeader: the screen title and Riyadh until the teacher loads', () => {
  expect(teacherHeader(undefined)).toEqual({
    title: t.calendar.teacherCalendar,
    teacherTz: RIYADH_TZ,
  });
});

test('teacherHeader: the loaded teacher names the screen and gives the zone', () => {
  const teacher = { display_name_ar: 'أ', display_name_en: 'A', tz: 'Africa/Cairo' };
  expect(teacherHeader(teacher)).toEqual({
    title: teacherName(teacher, locale),
    teacherTz: 'Africa/Cairo',
  });
  expect(teacherHeader({ ...teacher, tz: null }).teacherTz).toBe(RIYADH_TZ);
});

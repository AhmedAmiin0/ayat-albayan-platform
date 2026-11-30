import type { Teacher } from '@ab/shared';
import { teacherFixture, timeOffFixture } from '@ab/shared/testing';

export const FATMA: Teacher = teacherFixture({
  id: 't1',
  display_name_ar: 'فاطمة الزهراء',
  display_name_en: 'Fatma',
  gender: 'female',
  programs: ['quran'],
  phone_e164: '+201066123049',
  meeting_link: 'https://meet.google.com/xqa-ngdu-fpe',
  meeting_mode: null,
  platform_classroom: false,
  status: 'active',
  tz: 'Africa/Cairo',
  rate_30: 60,
  rate_45: 85,
  rate_60: null,
  rate_90: null,
  max_students: 12,
});
export const RESPONSES: Record<string, unknown> = {
  '/teachers/t1': FATMA,
  '/teachers/t1/availability': [
    { id: 'a1', weekday: 6, start_time: '15:00', end_time: '18:00', tz: 'Africa/Cairo' },
  ],
  '/teachers/t1/time-off': [timeOffFixture({ reason: 'سفر' })],
};

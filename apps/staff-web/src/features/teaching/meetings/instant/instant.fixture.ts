import { studentListItemFixture } from '@ab/shared/testing';

export const STUDENT = studentListItemFixture({
  id: 's-1',
  code: 'AB-0001',
  name: 'سهيلة محمد',
  guardian_phone: '',
});
export const TEACHER_ID = 'e8888888-8888-4888-8888-888888888881';
export const TEACHER = {
  id: TEACHER_ID,
  display_name_ar: 'أبرار',
  gender: 'female',
  programs: ['quran'],
  tz: 'Asia/Riyadh',
  meeting_link: null,
  platform_classroom: false,
  students_count: 1,
  max_students: null,
  has_availability: true,
};
export const CLASH = {
  kind: 'teacher_busy',
  startsAt: '2026-10-05T13:07:00.000Z',
  endsAt: '2026-10-05T13:37:00.000Z',
  lessonId: 'x',
};

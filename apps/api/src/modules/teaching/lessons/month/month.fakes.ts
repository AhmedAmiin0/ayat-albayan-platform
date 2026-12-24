import { LESSON_ID, STUDENT_ID, TEACHER_ID } from '@/modules/teaching/lessons/lessons.fakes';
import type { MonthLessonRow, MonthTeacherRow } from './month.repo';

export const monthTeacherRow = (over: Partial<MonthTeacherRow> = {}): MonthTeacherRow => ({
  id: TEACHER_ID,
  display_name_ar: 'معلمة',
  display_name_en: 'Teacher A',
  gender: 'female',
  programs: ['quran'],
  ...over,
});

export const monthLessonRow = (over: Partial<MonthLessonRow> = {}): MonthLessonRow => ({
  id: LESSON_ID,
  starts_at: '2026-12-24T15:00:00.000Z',
  ends_at: '2026-12-24T15:30:00.000Z',
  status: 'confirmed',
  teacher_id: TEACHER_ID,
  makeup_of_id: null,
  rule: { package: 'trial' },
  lesson_students: [{ student: { id: STUDENT_ID, name: 'Student A' } }],
  ...over,
});

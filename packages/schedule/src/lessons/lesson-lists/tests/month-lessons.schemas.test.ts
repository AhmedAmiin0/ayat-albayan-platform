import { describe, expect, it } from 'vitest';
import { lessonListRoutes as routes } from '..';

const ID = '00000000-0000-4000-8000-000000000001';
const lesson = {
  id: ID,
  starts_at: '2026-12-24T09:00:00.000Z',
  ends_at: '2026-12-24T09:30:00.000Z',
  status: 'confirmed',
  teacher_id: ID,
  trial: false,
  makeup: false,
  students: [{ id: ID, name: 'Student A' }],
};
const teacher = {
  id: ID,
  display_name_ar: 'T',
  display_name_en: null,
  gender: 'female',
  programs: ['quran'],
};
const month = {
  from: lesson.starts_at,
  to: lesson.ends_at,
  teachers: [teacher],
  lessons: [lesson],
};

describe('GET /lessons/month answer', () => {
  it('holds the grid lessons and the teachers the filters need', () => {
    expect(routes.month.response.parse(month)).toEqual(month);
  });

  it('strips what a month cell never draws', () => {
    const extra = { ...lesson, meeting_link: 'x', cancel_reason: 'y' };
    const parsed = routes.month.response.parse({ ...month, lessons: [extra] });
    expect(Object.keys(parsed.lessons[0] ?? {}).sort()).toEqual(Object.keys(lesson).sort());
  });

  it('refuses an unknown status or a lesson without its teacher', () => {
    const bad = [{ ...lesson, status: 'gone' }];
    expect(routes.month.response.safeParse({ ...month, lessons: bad }).success).toBe(false);
    const { teacher_id: _t, ...orphan } = lesson;
    expect(routes.month.response.safeParse({ ...month, lessons: [orphan] }).success).toBe(false);
  });
});

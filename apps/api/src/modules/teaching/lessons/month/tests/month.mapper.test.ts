import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { toMonth } from '@/modules/teaching/lessons/month/month.mapper';
import { monthLessonRow, monthTeacherRow } from '@/modules/teaching/lessons/month/month.fakes';

const WINDOW = { from: new Date('2026-11-27T21:00:00Z'), to: new Date('2027-01-01T21:00:00Z') };
const toMonthLesson = (row: ReturnType<typeof monthLessonRow>) =>
  toMonth({ window: WINDOW, teachers: [], lessons: [row] }).lessons[0];

describe('a month lesson', () => {
  it('a makeup of a weekly lesson: no trial, makeup on', () => {
    const row = monthLessonRow({ makeup_of_id: 'x', rule: { package: 'monthly' } });
    expect(toMonthLesson(row)).toMatchObject({ trial: false, makeup: true });
  });

  it('a one-off without a rule, and a student row it cannot read', () => {
    const row = monthLessonRow({ rule: null, lesson_students: [{ student: null }] });
    expect(toMonthLesson(row)).toMatchObject({ trial: false, students: [] });
  });
});

describe('toMonth', () => {
  it('names the window it answers', () => {
    const window = { from: new Date('2026-11-27T21:00:00Z'), to: new Date('2027-01-01T21:00:00Z') };
    const month = toMonth({ window, teachers: [monthTeacherRow()], lessons: [] });
    expect([month.from, month.to, month.teachers.length]).toEqual([
      '2026-11-27T21:00:00.000Z',
      '2027-01-01T21:00:00.000Z',
      1,
    ]);
  });

  it('six weeks of a busy academy stay small: 565 lessons, about 170 kB, under 25 kB gzipped', () => {
    const lessons = Array.from({ length: 565 }, (_, i) =>
      monthLessonRow({ id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}` }),
    );
    const window = { from: new Date('2026-04-24T21:00:00Z'), to: new Date('2026-06-05T21:00:00Z') };
    const body = JSON.stringify(toMonth({ window, teachers: [monthTeacherRow()], lessons }));
    expect(body.length).toBeLessThan(180_000);
    expect(gzipSync(body).length).toBeLessThan(25_000);
  });
});

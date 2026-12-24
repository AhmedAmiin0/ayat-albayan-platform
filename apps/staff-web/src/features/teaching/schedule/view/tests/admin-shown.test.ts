import { describe, expect, it } from 'vitest';
import { shownOf, withTeachers } from '@/features/teaching/schedule/view';

const T1 = {
  id: 't1',
  display_name_ar: 'Teacher B',
  gender: 'female' as const,
  programs: ['quran' as const],
};
const T2 = { ...T1, id: 't2', programs: ['arabic' as const] };
const lesson = (id: string, teacher_id: string, status: 'confirmed' | 'cancelled_by_admin') => ({
  id,
  starts_at: '2026-10-04T14:00:00.000Z',
  ends_at: '2026-10-04T15:00:00.000Z',
  status,
  teacher_id,
  trial: false,
  makeup: false,
  students: [{ id: 's1', name: 'Student A' }],
});
const MONTH = {
  from: 'a',
  to: 'b',
  teachers: [T1, T2],
  lessons: [
    lesson('a', 't1', 'confirmed'),
    lesson('b', 't2', 'confirmed'),
    lesson('c', 't1', 'cancelled_by_admin'),
    lesson('d', 'tx', 'confirmed'),
  ],
};

describe('month filters', () => {
  it('names each lesson by its teacher and drops one of no known teacher', () => {
    expect(withTeachers(MONTH).lessons.map((l) => [l.id, l.teacher.display_name_ar])).toEqual([
      ['a', 'Teacher B'],
      ['b', 'Teacher B'],
      ['c', 'Teacher B'],
    ]);
  });

  it('keeps the program teachers and hides closed lessons until asked', () => {
    const data = withTeachers(MONTH);
    expect(shownOf(data, { program: 'quran' }).shown.map((l) => l.id)).toEqual(['a']);
    expect(shownOf(data, { closed: true, teachers: ['t1'] }).shown.map((l) => l.id)).toEqual([
      'a',
      'c',
    ]);
    expect(shownOf(undefined, {})).toEqual({ all: [], teachers: [], shown: [] });
  });
});

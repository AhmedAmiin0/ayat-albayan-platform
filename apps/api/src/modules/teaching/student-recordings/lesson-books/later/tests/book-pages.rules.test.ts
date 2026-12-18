import { describe, expect, it } from 'vitest';
import { readerOf } from '@/modules/teaching/student-recordings/lesson-books/later/book-pages.rules';

const lesson = { teacher_id: 'teacher-1', student_ids: ['s1', 's2'] };
const check = (over: object = {}) => ({
  admin: false,
  teacherId: null,
  lesson,
  family: null,
  ...over,
});

describe('readerOf: who reads a lesson’s marked pages (docs/78 later view)', () => {
  it('the lesson teacher and an admin read every student', () => {
    expect(readerOf(check({ teacherId: 'teacher-1' }))).toEqual({ kind: 'all' });
    expect(readerOf(check({ admin: true }))).toEqual({ kind: 'all' });
  });

  it('a family reads its own students on this lesson only', () => {
    expect(readerOf(check({ family: ['s2', 's9'] }))).toEqual({
      kind: 'family',
      studentIds: ['s2'],
    });
  });

  it('a family of another lesson is not found; other staff are forbidden', () => {
    expect(readerOf(check({ family: ['s9'] }))).toEqual({ kind: 'not_found' });
    expect(readerOf(check({ family: [] }))).toEqual({ kind: 'not_found' });
    expect(readerOf(check({ teacherId: 'teacher-2' }))).toEqual({ kind: 'forbidden' });
  });
});

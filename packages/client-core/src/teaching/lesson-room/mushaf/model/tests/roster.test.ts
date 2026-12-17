import { describe, expect, it } from 'vitest';
import { ADMIN, ASSISTANT, STUDENT, TEACHER } from '../../testing/mushaf-state.builder';
import { answererOf } from '../mushaf-roster';

const ADMIN_0 = { identity: 'admin-0', role: 'admin' } as const;
const TEACHER_Z = { identity: 'z-teacher', role: 'teacher' } as const;

describe('which leader answers', () => {
  it('the teacher, even when an admin sorts first by identity', () => {
    expect(answererOf([ADMIN_0, STUDENT, TEACHER_Z], STUDENT.identity)).toBe('z-teacher');
  });

  it('with no teacher, the lowest identity among the leaders', () => {
    expect(answererOf([ADMIN, ADMIN_0, STUDENT], STUDENT.identity)).toBe('admin-0');
  });

  it('never the asker itself, and nobody when no other leader is there', () => {
    expect(answererOf([TEACHER, ADMIN], TEACHER.identity)).toBe('admin-1');
    expect(answererOf([TEACHER, STUDENT, ASSISTANT], TEACHER.identity)).toBeNull();
    expect(answererOf([], STUDENT.identity)).toBeNull();
  });

  it('two teachers: the lower identity', () => {
    expect(answererOf([TEACHER_Z, TEACHER], STUDENT.identity)).toBe('teacher-1');
  });
});

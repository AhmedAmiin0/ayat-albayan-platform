import { describe, expect, it } from 'vitest';
import type { FamilyStudent } from '@/common/push/family-readers';
import { isStudentIn, stillInside, type ParticipantRow } from '@/common/rules/room-inside';

const STUDENT: FamilyStudent = {
  id: 's-1',
  name: 'أحمد',
  tz: 'Asia/Riyadh',
  profile_id: 'p-student',
  guardian: { profile_id: 'p-guardian', tz: 'Asia/Riyadh' },
};
const row = (over: Partial<ParticipantRow>): ParticipantRow => ({
  role: 'student',
  user_id: null,
  entered_at: '2026-12-24T18:00:00Z',
  left_at: null,
  link: null,
  ...over,
});

describe('stillInside', () => {
  it('is in from the entry until the leave', () => {
    expect(stillInside(row({}))).toBe(true);
    expect(stillInside(row({ left_at: '2026-12-24T18:05:00Z' }))).toBe(false);
    expect(stillInside(row({ entered_at: null }))).toBe(false);
  });
});

describe('isStudentIn', () => {
  it.each([
    ['the student’s own login', { user_id: 'p-student' }, true],
    ['the guardian’s login', { user_id: 'p-guardian' }, true],
    ['a link made for the student', { link: { student_id: 's-1', sent_for_student_id: null } }, true],
    ['a link staff sent for the student', { link: { student_id: null, sent_for_student_id: 's-1' } }, true],
    ['another login', { user_id: 'p-other' }, false],
    ['another student’s link', { link: { student_id: 's-2', sent_for_student_id: null } }, false],
    ['a guest with no login and no link', {}, false],
  ])('%s → %s', (_label, over, inside) => {
    expect(isStudentIn(STUDENT, row(over))).toBe(inside);
  });

  it('a student without logins is found only by a link', () => {
    const alone: FamilyStudent = { ...STUDENT, profile_id: null, guardian: null };
    expect(isStudentIn(alone, row({ user_id: 'p-student' }))).toBe(false);
  });
});

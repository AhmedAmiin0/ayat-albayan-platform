import { aThreadDetail } from '@ab/shared/testing';
import { NOW, thread, uid } from '@/inbox/shared/thread-fixtures';
import { child, family } from '@/inbox/subscription/people-fixtures';
import { asksRating, firstStudent, lessonsOf } from './thread-body';

const guardian = { ...thread, guardian_id: uid('g1') };
const closed = { ...guardian, last_inbound_at: '2026-09-30T09:00:00Z' };

test('asksRating: only an admin, a guardian and a closed 24-hour window', () => {
  expect(asksRating({ kind: 'admin' }, closed, NOW)).toBe(true);
  expect(asksRating({ kind: 'admin' }, guardian, NOW)).toBe(false);
  expect(asksRating({ kind: 'admin' }, { ...closed, guardian_id: null }, NOW)).toBe(false);
  expect(asksRating({ kind: 'teacher', teacherId: 't1' }, closed, NOW)).toBe(false);
  expect(asksRating({ kind: 'admin' }, null, NOW)).toBe(false);
});

test('lessonsOf: one stable empty list until the page has lessons', () => {
  expect(lessonsOf(undefined)).toBe(lessonsOf({}));
  const lessons = aThreadDetail().lessons;
  expect(lessonsOf({ lessons })).toBe(lessons);
});

test('firstStudent: the first student, none on a page saved before `people`', () => {
  const student = child();
  expect(firstStudent({ people: family([student]) })).toBe(student.name);
  expect(firstStudent({})).toBeNull();
  expect(firstStudent(undefined)).toBeNull();
});

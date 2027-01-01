import { t } from '@ab/mobile-kit';
import { studentNote } from './student-note';

test.each([
  ['new', null, t.alerts.needsTeacher],
  ['trial', null, t.alerts.needsTeacher],
  ['pending_subscription', null, t.alerts.needsTeacher],
  ['active', null, t.alerts.needsTeacher],
  ['active', 'أ. منى', null],
  ['pending_renewal', null, t.alerts.needsTeacher],
  ['pending_renewal', 'أ. منى', null],
  ['expired', null, t.alerts.needsTeacher],
  ['paused', null, null],
  ['churned', null, null],
] as const)('%s with teacher %s → %s', (status, teacher_name, note) => {
  expect(studentNote({ status, teacher_name })).toBe(note);
});

test('no note beside a man who teaches her in lessons the file does not name', () => {
  const row = { teacher_name: null, man_name: 'أ. عمر', status: 'active' } as const;
  expect(studentNote(row)).toBeNull();
  expect(studentNote({ ...row, man_name: null })).toBe(t.alerts.needsTeacher);
});

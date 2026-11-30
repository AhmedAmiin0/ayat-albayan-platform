import { details } from '@/sales/sales/student/fixtures';
import { viewOf } from '@/sales/sales/student/SalesStudentScreen/sales-student-view';

const student = details().student;

test('a file with no mine flag reads as hers and lets her act', () => {
  const view = viewOf({ ...details(), mine: undefined }, false);
  expect(view).toMatchObject({ mine: true, acts: true, phone: student.guardian_phone });
});

test('another seller acts on a student not hers only with renew_any', () => {
  expect(viewOf(details({ mine: false }), false)).toMatchObject({ mine: false, acts: false });
  expect(viewOf(details({ mine: false }), true)).toMatchObject({ mine: false, acts: true });
});

test('the subtitle drops the phone and the about line the teacher when they are missing', () => {
  const bare = details({ student: { ...student, guardian_phone: null, teacher_name: null } });
  const view = viewOf(bare, false);
  expect(view.subtitle).toContain('AB-0183');
  expect(view.subtitle).not.toContain('·');
  expect(view.about).toHaveLength(1);
});

test('the subtitle and about line carry the phone and the teacher when present', () => {
  const view = viewOf(details(), false);
  expect(view.subtitle).toContain(' · ');
  expect(view.about).toHaveLength(2);
});

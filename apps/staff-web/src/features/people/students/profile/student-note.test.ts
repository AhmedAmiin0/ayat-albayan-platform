import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { studentNote } from './student-note';

describe('studentNote (hamish, docs/07 §6)', () => {
  it('a trial or active student without a teacher needs one', () => {
    expect(studentNote({ teacher_name: null, status: 'trial' })).toBe(t.alerts.needsTeacher);
    expect(studentNote({ teacher_name: null, status: 'active' })).toBe(t.alerts.needsTeacher);
  });

  it('a pending_renewal student is current: without a teacher it needs one too', () => {
    expect(studentNote({ teacher_name: null, status: 'pending_renewal' })).toBe(t.alerts.needsTeacher);
    expect(studentNote({ teacher_name: 'أ. هبة', status: 'pending_renewal' })).toBeNull();
  });

  it('no note beside a man who teaches her in lessons the file does not name', () => {
    const row = { teacher_name: null, man_name: 'أ. عمر', status: 'active' } as const;
    expect(studentNote(row)).toBeNull();
    expect(studentNote({ ...row, man_name: null })).toBe(t.alerts.needsTeacher);
  });

  it('no note with a teacher, or for paused / churned students', () => {
    expect(studentNote({ teacher_name: 'أ. هبة', status: 'active' })).toBeNull();
    expect(studentNote({ teacher_name: null, status: 'paused' })).toBeNull();
    expect(studentNote({ teacher_name: null, status: 'churned' })).toBeNull();
  });
});

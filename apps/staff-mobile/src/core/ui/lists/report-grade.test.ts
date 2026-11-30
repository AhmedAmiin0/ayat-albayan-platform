import { t } from '@ab/mobile-kit';
import { gradeOrAttendance } from './report-grade';

describe('gradeOrAttendance', () => {
  it('prefers the overall grade', () => {
    expect(gradeOrAttendance({ grade_overall: 'excellent', attendance: 'on_time' })).toBe(
      t.enums.grade.excellent,
    );
  });

  it('falls back to the attendance without a grade', () => {
    expect(gradeOrAttendance({ grade_overall: null, attendance: 'absent' })).toBe(
      t.enums.attendance.absent,
    );
  });

  it('is null when neither was recorded', () => {
    expect(gradeOrAttendance({ grade_overall: null, attendance: null })).toBeNull();
  });
});

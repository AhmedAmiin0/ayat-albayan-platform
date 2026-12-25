import { describe, expect, it, vi } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import type { TeacherStudentScope } from '@/modules/people/teacher-students';
import { StudentAttendanceModule } from '@/modules/sales/sales-students/attendance';
import { StudentAttendanceRepo } from '@/modules/sales/sales-students/attendance/student-attendance.repo';
import { ScopedAttendanceRepo } from '@/modules/sales/sales-students/attendance/teacher-file/scoped-attendance.repo';

const QUERY = { teacherId: 't1', studentId: 's1', since: new Date('2026-07-30T10:00:00Z') };

function rig(taught: boolean, theirs: readonly string[]) {
  const { db } = fakeDb({ lessons: [{ data: taught ? [{ id: 'l1', own: [] }] : [] }] });
  const among = vi.fn(async () => theirs);
  const repo = new ScopedAttendanceRepo(db, { among } as unknown as TeacherStudentScope);
  return { repo, among };
}

describe('the teacher’s student file: taught, and still hers (docs/81 §5.10)', () => {
  it('taught, and the scope names the student: yes', async () => {
    const { repo, among } = rig(true, ['s1']);
    await expect(repo.taughtBy(QUERY)).resolves.toBe(true);
    expect(among).toHaveBeenCalledWith('t1', ['s1']);
  });

  it('taught as a stand-in too long ago: no', async () => {
    await expect(rig(true, []).repo.taughtBy(QUERY)).resolves.toBe(false);
  });

  it('never taught: no, and the scope is not asked', async () => {
    const { repo, among } = rig(false, ['s1']);
    await expect(repo.taughtBy(QUERY)).resolves.toBe(false);
    expect(among).not.toHaveBeenCalled();
  });

  it('is what the module gives everybody who reads the student file', () => {
    const provided = { provide: StudentAttendanceRepo, useClass: ScopedAttendanceRepo };
    expect(Reflect.getMetadata('providers', StudentAttendanceModule)).toContainEqual(provided);
  });
});

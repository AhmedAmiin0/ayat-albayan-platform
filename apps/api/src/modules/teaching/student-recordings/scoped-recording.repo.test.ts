import { describe, expect, it, vi } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import type { TeacherStudentScope } from '@/modules/people/teacher-students';
import { ScopedRecordingRepo } from './scoped-recording.repo';
import { StudentRecordingsModule } from './student-recordings.module';
import { StudentRecordingRepo } from './student-recordings.repo';

const QUERY = { teacherId: 't1', studentId: 's1' };

/** `own`: a lesson of theirs as the regular teacher; `taught`: any lesson, a stand-in's too. */
function rig(taught: boolean, theirs: readonly string[], own = false) {
  const found = (is: boolean) => ({ data: is ? [{ lesson_id: 'l1' }] : [] });
  const { db, calls } = fakeDb({ lesson_students: [found(own), found(taught)] });
  const among = vi.fn(async () => theirs);
  const repo = new ScopedRecordingRepo(db, { among } as unknown as TeacherStudentScope);
  return { repo, among, calls };
}

describe('the recordings a teacher opens for a lesson of theirs (docs/83 §5.10)', () => {
  it('a lesson of theirs, and the scope names the student: yes', async () => {
    const { repo, among } = rig(true, ['s1']);
    await expect(repo.taughtBy(QUERY)).resolves.toBe(true);
    expect(among).toHaveBeenCalledWith('t1', ['s1']);
  });

  it('a lesson of their own opens them for good: the scope of 90 days is not asked', async () => {
    const { repo, among, calls } = rig(true, [], true);
    await expect(repo.taughtBy(QUERY)).resolves.toBe(true);
    expect(among).not.toHaveBeenCalled();
    expect(calls).toContainEqual(
      expect.objectContaining({ method: 'is', args: ['lessons.stand_in_for', null] }),
    );
  });

  it('a stand-in lesson too long ago: no', async () => {
    await expect(rig(true, []).repo.taughtBy(QUERY)).resolves.toBe(false);
  });

  it('no lesson of theirs: no, and the scope is not asked', async () => {
    const { repo, among } = rig(false, ['s1']);
    await expect(repo.taughtBy(QUERY)).resolves.toBe(false);
    expect(among).not.toHaveBeenCalled();
  });

  it('is what the module gives everybody who reads the recordings', () => {
    const provided = { provide: StudentRecordingRepo, useClass: ScopedRecordingRepo };
    expect(Reflect.getMetadata('providers', StudentRecordingsModule)).toContainEqual(provided);
  });
});

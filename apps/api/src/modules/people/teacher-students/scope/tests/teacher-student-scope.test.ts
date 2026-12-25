import { describe, expect, it } from 'vitest';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { readerOf } from '@/common/settings/settings.fakes';
import { HrPartGate } from '@/modules/platform/hr-gate';
import { HrSettings } from '@/modules/platform/hr-gate/hr.settings';
import {
  TeacherStudentScope,
  TeacherStudentScopeRepo,
} from '@/modules/people/teacher-students/scope';

const RPC = 'rpc:teacher_student_ids';

function rig(on: boolean, answer: FakeResult = { data: ['s1', 's2'] }) {
  const f = fakeDb({ [RPC]: [answer] });
  const gate = new HrPartGate(readerOf(HrSettings, { hr_leave_lessons_enabled: on }));
  const scope = new TeacherStudentScope(gate, new TeacherStudentScopeRepo(f.db));
  return { calls: f.calls, scope };
}

describe('TeacherStudentScope: one function says whose students they are (docs/81 §5.10)', () => {
  it('the part on: keeps only the students the function names, in the order given', async () => {
    const { scope, calls } = rig(true);
    await expect(scope.among('t1', ['s9', 's2', 's1'])).resolves.toEqual(['s2', 's1']);
    expect(calls).toEqual([{ table: RPC, method: 'rpc', args: [{ p_teacher_id: 't1' }] }]);
  });

  it('the part off: every student given stays and the database is not asked', async () => {
    const { scope, calls } = rig(false);
    await expect(scope.among('t1', ['s9'])).resolves.toEqual(['s9']);
    expect(calls).toEqual([]);
  });

  it('nobody to ask about: the database is not asked', async () => {
    const { scope, calls } = rig(true);
    await expect(scope.among('t1', [])).resolves.toEqual([]);
    expect(calls).toEqual([]);
  });

  it('a stranger’s student is nobody’s', async () => {
    await expect(rig(true, { data: [] }).scope.among('t1', ['s9'])).resolves.toEqual([]);
  });

  it('a database that fails is an error, never a yes', async () => {
    const { scope } = rig(true, { error: { message: 'down' } });
    await expect(scope.among('t1', ['s1'])).rejects.toThrow();
  });
});

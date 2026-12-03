import { describe, expect, it } from 'vitest';
import type { AuditService } from '@/common/audit/audit.service';
import { fakeDb } from '@/common/db/testing/fake-db';
import { LeadLink } from '@/modules/people/students/lead-link.repo';
import { StudentsWriteRepo } from './students-write.repo';

describe('StudentsWriteRepo', () => {
  it('updates on the id only without an expected status', async () => {
    const { db, calls } = fakeDb({ students: [{ data: { id: 's1' } }] });
    await new StudentsWriteRepo(db).update({ id: 's1', patch: { notes: 'x' } });
    expect(calls.filter((c) => c.method === 'eq').map((c) => c.args)).toEqual([['id', 's1']]);
  });

  it('compares the status when one is expected', async () => {
    const { db, calls } = fakeDb({ students: [{ data: null }] });
    const input = { id: 's1', patch: { notes: 'x' }, expected: 'trial' as const };
    const res = await new StudentsWriteRepo(db).update(input);
    const eqs = calls.filter((c) => c.method === 'eq').map((c) => c.args);
    expect(eqs).toEqual([
      ['id', 's1'],
      ['status', 'trial'],
    ]);
    expect(res.data).toBeNull();
  });

  it('returns the deleted rows', async () => {
    const { db, argsOf } = fakeDb({ students: [{ data: [{ id: 's1' }] }] });
    const res = await new StudentsWriteRepo(db).remove('s1');
    expect(argsOf('students', 'eq')).toEqual(['id', 's1']);
    expect(res.data).toEqual([{ id: 's1' }]);
  });

  it('builds the lead link on the same client', () => {
    const { db } = fakeDb({});
    const audit = { record: async () => undefined } as unknown as AuditService;
    expect(new StudentsWriteRepo(db).leadLink(audit)).toBeInstanceOf(LeadLink);
  });
});

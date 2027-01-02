import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { PaperKindsRepo } from '@/modules/people/staff/papers/store/paper-kinds.repo';
import { ID, identity } from '@/modules/people/staff/papers/tests/staff-papers.rows';

const { id: _, key: _key, position: _at, active: _on, ...KIND } = identity;

describe('PaperKindsRepo', () => {
  it('lists every kind by position, the switched-off ones too', async () => {
    const { db, calls } = fakeDb({ staff_paper_kinds: [{ data: [identity] }] });
    expect(await new PaperKindsRepo(db).all()).toEqual([identity]);
    expect(calls.filter((c) => c.method === 'eq')).toEqual([]);
    expect(calls.find((c) => c.method === 'order')?.args).toEqual(['position']);
  });

  it('puts a new kind after the last one', async () => {
    const rows = [{ data: { position: 7 } }, { data: identity }];
    const { db, argsOf } = fakeDb({ staff_paper_kinds: rows });
    expect(await new PaperKindsRepo(db).insert(KIND, ID.admin)).toEqual(identity);
    expect(argsOf('staff_paper_kinds', 'insert')).toEqual([
      { ...KIND, position: 8, created_by: ID.admin },
    ]);
  });

  it('gives the first kind of all the first place', async () => {
    const { db, argsOf } = fakeDb({ staff_paper_kinds: [{ data: null }, { data: identity }] });
    await new PaperKindsRepo(db).insert(KIND, ID.admin);
    expect(argsOf('staff_paper_kinds', 'insert')).toMatchObject([{ position: 1 }]);
  });

  it('answers null for a kind that is not there', async () => {
    const { db } = fakeDb({ staff_paper_kinds: [{ data: null }] });
    expect(await new PaperKindsRepo(db).update(ID.nobody, { active: false })).toBeNull();
  });

  it('refuses a name another kind has', async () => {
    const error = { code: '23505', message: 'violates constraint "staff_paper_kinds_name_key"' };
    const { db } = fakeDb({ staff_paper_kinds: [{ error }] });
    const naming = new PaperKindsRepo(db).update(identity.id, { name_ar: 'الهوية' });
    const taken = { status: 409, response: { code: 'paper_kind_name_taken' } };
    await expect(naming).rejects.toMatchObject(taken);
  });
});

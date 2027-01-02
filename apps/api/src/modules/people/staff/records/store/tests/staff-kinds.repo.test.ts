import { aPaperKind } from '@ab/shared/testing';
import { expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { StaffKindsRepo } from '@/modules/people/staff/records/store/staff-kinds.repo';

it('reads the rule of every kind by position, the switched-off ones too', async () => {
  const { position: _at, ...rule } = aPaperKind('contract').build();
  const { db, calls } = fakeDb({ staff_paper_kinds: [{ data: [{ ...rule, active: false }] }] });
  expect(await new StaffKindsRepo(db).all()).toEqual([{ ...rule, active: false }]);
  expect(calls.filter((c) => c.method !== 'select').map((c) => [c.method, ...c.args])).toEqual([
    ['order', 'position'],
    ['order', 'id'],
    ['limit', 200],
  ]);
});

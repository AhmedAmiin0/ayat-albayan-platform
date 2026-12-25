import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { StaffContractsRepo } from '@/modules/people/staff/records/store/staff-contracts.repo';
import { contractRow, ID } from '@/modules/people/staff/records/tests/staff-records.rows';

const REF = { memberId: ID.member, id: ID.contract };
const { id: _, updated_at: readAt, ...CONTRACT } = contractRow();

describe('StaffContractsRepo', () => {
  it("reads a person's contracts newest first, and never an amount", async () => {
    const { db, argsOf } = fakeDb({ staff_contracts: [{ data: [contractRow()] }] });
    expect(await new StaffContractsRepo(db).ofMember(ID.member)).toEqual([contractRow()]);
    expect(argsOf('staff_contracts', 'eq')).toEqual(['member_id', ID.member]);
    expect(argsOf('staff_contracts', 'order')).toEqual(['from_day', { ascending: false }]);
    expect(String(argsOf('staff_contracts', 'select'))).not.toMatch(/amount|rate|salary/);
  });

  it('finds a contract only as this member’s', async () => {
    const { db, calls } = fakeDb({ staff_contracts: [{ data: null }] });
    expect(await new StaffContractsRepo(db).one(REF)).toBeNull();
    expect(calls.filter((c) => c.method === 'eq').map((c) => c.args)).toEqual([
      ['id', ID.contract],
      ['member_id', ID.member],
    ]);
  });

  it('changes a contract only while it is still the one that was read', async () => {
    const { db, calls } = fakeDb({ staff_contracts: [{ data: null }] });
    const change = { ref: REF, readAt, contract: CONTRACT };
    expect(await new StaffContractsRepo(db).update(change)).toBeNull();
    expect(calls.map((c) => [c.method, ...c.args]).slice(0, 4)).toEqual([
      ['update', CONTRACT],
      ['eq', 'id', ID.contract],
      ['eq', 'member_id', ID.member],
      ['eq', 'updated_at', readAt],
    ]);
  });

  it.each([
    ['staff_contracts_no_overlap', '23P01', { status: 409, code: 'contract_overlap' }],
    ['staff_contracts_fixed_check', '23514', { status: 400, code: 'until_day_required' }],
    ['staff_contracts_days_check', '23514', { status: 400, code: 'end_before_start' }],
    ['staff_contracts_trial_check', '23514', { status: 400, code: 'end_before_start' }],
  ])('answers %s with its own code', async (constraint, sqlstate, { status, code }) => {
    const error = { code: sqlstate, message: `violates constraint "${constraint}"` };
    const { db } = fakeDb({ staff_contracts: [{ error }] });
    const adding = new StaffContractsRepo(db).insert(ID.member, CONTRACT, ID.login);
    await expect(adding).rejects.toMatchObject({ status, response: { code } });
  });
});

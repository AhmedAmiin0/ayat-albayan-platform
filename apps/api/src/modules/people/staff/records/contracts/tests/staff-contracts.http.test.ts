import type { StaffContractCreate } from '@ab/shared';
import { aPaperKind } from '@ab/shared/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { conflict } from '@/common/http/errors';
import {
  staffApp,
  USERS,
  type StaffApp,
} from '@/modules/people/staff/records/tests/staff-records.fakes';
import { contractRow, ID, person } from '@/modules/people/staff/records/tests/staff-records.rows';

const LIST = `/hr/staff/${ID.member}/contracts`;
const ONE = `${LIST}/${ID.contract}`;
const ROW = contractRow();
const FIXED = {
  ...{ kind: 'fixed', paid_by: 'month', from_day: '2026-01-04', until_day: '2100-01-03' },
  ...{ trial_until: null, notice_days: 30, registered_no: 'ع-12', registered_on: null },
} satisfies StaffContractCreate;

describe('the contracts of a person', () => {
  let t: StaffApp;
  beforeAll(async () => {
    t = await staffApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    t.reset();
    t.people.person.mockResolvedValue(person());
    t.kinds.all.mockResolvedValue([aPaperKind('contract').build()]);
    t.contracts.one.mockResolvedValue(ROW);
  });

  const add = (body: object) => t.call({ method: 'POST', url: LIST, body });
  const patch = (body: object) => t.call({ method: 'PATCH', url: ONE, body });
  const lines = () => t.audit.record.mock.calls.map(([line]) => line);
  const nothingWritten = () => {
    for (const write of [t.contracts.insert, t.contracts.update, t.audit.record])
      expect(write).not.toHaveBeenCalled();
  };

  it('adds one and says how it stands today', async () => {
    t.contracts.insert.mockResolvedValue(contractRow(FIXED));
    const { status, body } = await add(FIXED);
    expect(status).toBe(201);
    expect(body).toEqual({
      ...{ ...FIXED, id: ID.contract, state: 'valid', days_left: expect.any(Number) },
    });
    expect(t.contracts.insert).toHaveBeenCalledWith(ID.member, FIXED, USERS.admin.id);
    expect(lines()).toEqual([
      {
        ...{ actorId: USERS.admin.id, entity: 'staff_members', entityId: ID.member },
        ...{ action: 'staff.contract_add', after: { fields: Object.keys(FIXED) } },
      },
    ]);
  });

  it('a second contract on the same days is 409', async () => {
    t.contracts.insert.mockRejectedValue(conflict('contract_overlap'));
    const refused = { status: 409, body: { code: 'contract_overlap' } };
    expect(await add({ ...FIXED, from_day: '2026-02-01' })).toMatchObject(refused);
    expect(t.audit.record).not.toHaveBeenCalled();
  });

  it('writes the whole contract back with what changed, over the one it read', async () => {
    t.contracts.update.mockResolvedValue(contractRow({ until_day: '2026-01-31' }));
    const ended = await patch({ until_day: '2026-01-31' });
    expect(ended).toMatchObject({ status: 200, body: { state: 'ended' } });
    const { id: _, updated_at: readAt, ...stored } = ROW;
    expect(t.contracts.update).toHaveBeenCalledWith({
      ref: { memberId: ID.member, id: ID.contract },
      readAt,
      contract: { ...stored, until_day: '2026-01-31' },
    });
    expect(lines()).toMatchObject([
      { action: 'staff.contract_update', after: { fields: ['until_day'] } },
    ]);
  });

  it.each([
    [{ kind: 'fixed' }, 'until_day_required'],
    [{ until_day: '2025-12-31' }, 'end_before_start'],
    [{ from_day: '2026-03-01', until_day: '2026-02-01' }, 'end_before_start'],
  ])('refuses %o against the stored contract', async (body, message) => {
    const refused = await patch(body);
    expect(refused.status).toBe(400);
    expect(refused.body.issues[0].message).toBe(message);
    nothingWritten();
  });

  it('is 409 changed when somebody else saved it in between', async () => {
    t.contracts.update.mockResolvedValue(null);
    const refused = { status: 409, body: { code: 'changed' } };
    expect(await patch({ paid_by: 'month' })).toMatchObject(refused);
    expect(t.audit.record).not.toHaveBeenCalled();
  });

  it("another member's contract is not found under this one", async () => {
    t.contracts.one.mockResolvedValue(null);
    const gone = { status: 404, body: { code: 'contract_not_found' } };
    expect(await patch({ paid_by: 'month' })).toMatchObject(gone);
    expect(t.contracts.one).toHaveBeenCalledWith({ memberId: ID.member, id: ID.contract });
    nothingWritten();
  });

  it('a member who is not there has no contracts to write', async () => {
    t.people.person.mockResolvedValue(null);
    const gone = { status: 404, body: { code: 'staff_not_found' } };
    expect(await add(FIXED)).toMatchObject(gone);
    expect(await patch({ paid_by: 'month' })).toMatchObject(gone);
    expect(t.contracts.one).not.toHaveBeenCalled();
    nothingWritten();
  });
});

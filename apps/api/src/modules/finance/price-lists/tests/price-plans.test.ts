import { beforeEach, describe, expect, it, vi } from 'vitest';
import { answerOfRejection } from '@/common/db/testing/db-answer';
import { PricePlans } from '@/modules/finance/price-lists/price-plans';
import { fakePriceTables, V1_ID, V2, V2_ID } from './price-tables.fakes';

const S = '00000000-0000-4000-8000-0000000000b1';

function deps() {
  return {
    repo: {
      studentPin: vi.fn(async (): Promise<{ id: string; price_list_id: string | null } | null> => ({
        id: S,
        price_list_id: V1_ID,
      })),
      setStudentPlan: vi.fn(async () => true),
    },
    tables: fakePriceTables(V2),
    audit: { record: vi.fn(async () => undefined) },
    owners: { scope: vi.fn(async () => null) },
  };
}

let d: ReturnType<typeof deps>;
let plans: PricePlans;
beforeEach(() => {
  d = deps();
  plans = new PricePlans(d.repo as never, d.tables as never, d.audit as never, d.owners as never);
});

describe('PricePlans.plan', () => {
  it('the pinned version and the current one', async () => {
    expect(await plans.plan(S)).toEqual({
      student_id: S,
      pinned: { id: V1_ID, version: 1 },
      current: { id: V2_ID, version: 2 },
    });
  });

  it('a student not pinned yet: pinned is null', async () => {
    d.repo.studentPin.mockResolvedValueOnce({ id: S, price_list_id: null });
    expect((await plans.plan(S)).pinned).toBeNull();
  });

  it('an unknown student is 404 student_not_found', async () => {
    d.repo.studentPin.mockResolvedValueOnce(null);
    expect(await answerOfRejection(plans.plan(S))).toMatchObject({
      status: 404,
      body: { code: 'student_not_found' },
    });
  });
});

describe('PricePlans.change (change plan)', () => {
  it('moves the student and audits the before and after versions', async () => {
    const plan = await plans.change({ studentId: S, priceListId: V2_ID, actorId: 'a1' });
    expect(d.repo.setStudentPlan).toHaveBeenCalledWith(S, V2_ID);
    expect(d.audit.record).toHaveBeenCalledWith({
      actorId: 'a1',
      entity: 'students',
      entityId: S,
      action: 'price_plan_change',
      before: { price_list_id: V1_ID },
      after: { price_list_id: V2_ID },
    });
    expect(plan.student_id).toBe(S);
  });

  it('an unknown version is 404 price_list_not_found and changes nothing', async () => {
    const missing = '00000000-0000-4000-8000-000000000999';
    const change = plans.change({ studentId: S, priceListId: missing, actorId: 'a1' });
    expect(await answerOfRejection(change)).toMatchObject({
      status: 404,
      body: { code: 'price_list_not_found' },
    });
    expect(d.repo.setStudentPlan).not.toHaveBeenCalled();
    expect(d.audit.record).not.toHaveBeenCalled();
  });

  it('an unknown student is 404 student_not_found and nothing is audited', async () => {
    d.repo.studentPin.mockResolvedValueOnce(null);
    const change = plans.change({ studentId: S, priceListId: V2_ID, actorId: 'a1' });
    expect(await answerOfRejection(change)).toMatchObject({
      status: 404,
      body: { code: 'student_not_found' },
    });
    expect(d.audit.record).not.toHaveBeenCalled();
  });

  it('a student deleted between the read and the write is 404 too', async () => {
    d.repo.setStudentPlan.mockResolvedValueOnce(false);
    const change = plans.change({ studentId: S, priceListId: V2_ID, actorId: 'a1' });
    expect(await answerOfRejection(change)).toMatchObject({ status: 404 });
    expect(d.audit.record).not.toHaveBeenCalled();
  });
});

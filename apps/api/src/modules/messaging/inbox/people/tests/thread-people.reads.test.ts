import { describe, expect, it, vi } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import type { BalanceRepo } from '@/modules/finance/subscriptions/money/balance.repo';
import type { PackagesService } from '@/modules/finance/subscriptions/money/packages.service';
import { subRow } from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { toStudentBalance, toSubscriptionView } from '@/modules/finance/subscriptions/subscriptions.mapper';
import { threadRow } from '@/modules/messaging/inbox/inbox.fakes';
import { threadPeople } from '@/modules/messaging/inbox/people/thread-people.repo';

const KID = { id: 's1', code: 'AB-0001', name: 'طالب', status: 'active', teacher: null };
const GUARDIAN_ROW = threadRow({ guardian_id: 'g1', guardian_name: 'ولي', lead_id: null });

function deps(results: Parameters<typeof fakeDb>[0], withPackage: boolean) {
  const { db, calls, argsOf } = fakeDb(results);
  const sub = subRow({ id: 'sub-a', status: 'active', price: 290 });
  const view = toSubscriptionView(sub, { balances: new Map(), paid: new Map() });
  const views = withPackage ? [view] : [];
  const many = vi.fn(async (kids: { id: string }[]) =>
    kids.map((k) => [k, toStudentBalance(k.id, views)]),
  );
  const packages = { studentBalances: many } as unknown as PackagesService;
  const balances = { forStudents: vi.fn(async () => []) } as unknown as BalanceRepo;
  return { deps: { db, packages, balances }, calls, argsOf };
}

describe('threadPeople refunds (DATA-2): one read for the family, refunds only', () => {
  it('the newest package carries its refunds in its own currency', async () => {
    const refunds = [
      { subscription_id: 'sub-a', amount: 200, currency: 'SAR', kind: 'refund' },
      { subscription_id: 'sub-a', amount: 90, currency: 'SAR', kind: 'refund' },
      { subscription_id: 'sub-a', amount: 5, currency: 'USD', kind: 'refund' },
    ];
    const t = deps({ students: [{ data: [KID] }], payments: [{ data: refunds }] }, true);
    const people = await threadPeople(t.deps, GUARDIAN_ROW);
    expect(people.students[0]?.subscription).toMatchObject({
      refunded_amount: 290,
      due_amount: 290,
    });
    expect([t.argsOf('payments', 'eq'), t.argsOf('payments', 'in')]).toEqual([
      ['kind', 'refund'],
      ['subscription_id', ['sub-a']],
    ]);
  });

  it('no child with a package → no payments read (an empty in() is a PostgREST error)', async () => {
    const t = deps({ students: [{ data: [KID] }] }, false);
    const people = await threadPeople(t.deps, GUARDIAN_ROW);
    expect(people.students[0]?.subscription).toBeNull();
    expect(t.calls.map((c) => c.table)).not.toContain('payments');
  });
});

import { describe, expect, it } from 'vitest';
import type { BalanceRow } from '@/modules/finance/subscriptions/money/balance.repo';
import { STUDENT_ID, subRow } from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { toStudentBalance, toSubscriptionView } from '@/modules/finance/subscriptions/subscriptions.mapper';
import type { SubRow } from '@/modules/finance/subscriptions/shared/subscriptions.repo';
import { toThreadStudent, type PeopleStudentRow } from '@/modules/messaging/inbox/people/thread-people.mapper';

const STUDENT: PeopleStudentRow = {
  id: STUDENT_ID,
  code: 'AB-0001',
  name: 'طالب',
  status: 'active',
  teacher: null,
};

const unit = (id: string, used: number, last = false): BalanceRow => ({
  subscription_id: id,
  student_id: STUDENT_ID,
  lessons_total: 8,
  lessons_used: used,
  remaining: 8 - used,
  is_last: last,
  ended_at: null,
  projected_end_at: null,
});

function card(subs: SubRow[], balances: BalanceRow[]) {
  const maps = {
    balances: new Map(balances.map((b) => [b.subscription_id, b])),
    paid: new Map<string, number>(),
  };
  const view = toStudentBalance(STUDENT_ID, subs.map((s) => toSubscriptionView(s, maps)));
  return toThreadStudent(STUDENT, view, new Map()).subscription;
}

const pkg = (id: string, status: SubRow['status'] = 'unpaid') =>
  subRow({ id, status, package: '8', lessons_total: 8 });

describe('toThreadStudent open_packages (DATA-2): how many packages the lessons left come from', () => {
  it('one package with lessons left → 1', () => {
    expect(card([pkg('a')], [unit('a', 3, true)])).toMatchObject({
      open_packages: 1,
      lessons_remaining: 5,
    });
  });

  it('two open copies of one package → 2, so the line never names one package for 16 lessons', () => {
    const v = card([pkg('a'), pkg('b')], [unit('a', 0), unit('b', 0, true)]);
    expect(v).toMatchObject({ open_packages: 2, lessons_remaining: 16, package_size: '8' });
  });

  it('a used-up package and a cancelled copy never count', () => {
    const subs = [pkg('a', 'expired'), pkg('b'), pkg('x', 'cancelled')];
    const v = card(subs, [unit('a', 8), unit('b', 2, true), unit('x', 0)]);
    expect(v).toMatchObject({ open_packages: 1, lessons_remaining: 6 });
  });

  it('attended past every package → 0 open', () => {
    expect(card([pkg('a')], [{ ...unit('a', 9, true), remaining: -1 }])).toMatchObject({
      open_packages: 0,
      lessons_remaining: -1,
    });
  });
});

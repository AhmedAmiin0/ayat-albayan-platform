import { describe, expect, it } from 'vitest';
import { STUDENT_ID, subRow } from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { toStudentBalance, toSubscriptionView } from '@/modules/finance/subscriptions/subscriptions.mapper';
import { toThreadStudent, type PeopleStudentRow } from '@/modules/messaging/inbox/people/thread-people.mapper';

const STUDENT: PeopleStudentRow = {
  id: STUDENT_ID,
  code: 'AB-0001',
  name: 'طالب',
  status: 'active',
  teacher: null,
};

function card(paid: number, refunded: ReadonlyMap<string, number>) {
  const sub = subRow({ id: 'a', status: 'active', package: '8', lessons_total: 8, price: 290 });
  const maps = { balances: new Map(), paid: new Map([['a', paid]]) };
  const view = toStudentBalance(STUDENT_ID, [toSubscriptionView(sub, maps)]);
  return toThreadStudent(STUDENT, view, refunded).subscription;
}

describe('toThreadStudent refunded_amount (DATA-2): a refund shows beside the paid state', () => {
  it('a full refund: nothing net paid, the whole price due and the refund named', () => {
    expect(card(0, new Map([['a', 290]]))).toMatchObject({
      status: 'active',
      paid_amount: 0,
      due_amount: 290,
      refunded_amount: 290,
    });
  });

  it('no refund on this package → 0, a refund of another package never counts', () => {
    expect(card(290, new Map([['other', 50]]))).toMatchObject({ refunded_amount: 0, due_amount: 0 });
  });
});

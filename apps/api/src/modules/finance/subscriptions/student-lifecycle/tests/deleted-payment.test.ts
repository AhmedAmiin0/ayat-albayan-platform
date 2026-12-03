import { describe, expect, it } from 'vitest';
import { deletedPaymentOf } from '@/modules/finance/subscriptions/student-lifecycle/deleted-payment';

describe('deletedPaymentOf: which deleted rows can revert a flip', () => {
  it('reads a positive payment row with its id', () => {
    const row = { id: 'p1', kind: 'payment', amount: '150.00', note: 'kept' };
    expect(deletedPaymentOf(row)).toEqual(row);
  });

  it.each([
    { id: 'p1', kind: 'refund', amount: 290 },
    { id: 'p1', kind: 'payment', amount: 0 },
    { kind: 'payment', amount: 290 },
    { id: 7, kind: 'payment', amount: 290 },
    null,
    'payment',
    [],
  ])('reads null from %j', (row) => {
    expect(deletedPaymentOf(row)).toBeNull();
  });
});

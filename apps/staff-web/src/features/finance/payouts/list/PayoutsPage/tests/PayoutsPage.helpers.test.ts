import { describe, expect, it, vi } from 'vitest';
import { PAYOUT } from '@/features/finance/subscriptions/money-fixture';
import {
  payoutsTotal,
  payoutTableColumns,
  teacherOptions,
} from '@/features/finance/payouts/list/PayoutsPage/PayoutsPage.helpers';

const named = (name: string, amount: number) => ({
  ...PAYOUT,
  amount,
  teacher: { ...PAYOUT.teacher, display_name_ar: name },
});

describe('payouts page helpers', () => {
  it('offers each teacher once', () => {
    const rows = [named('أ', 1), named('ب', 2), named('أ', 3)];
    expect(teacherOptions(rows)).toEqual([
      { value: 'أ', label: 'أ' },
      { value: 'ب', label: 'ب' },
    ]);
  });

  it('sums the month', () => {
    expect(payoutsTotal([named('أ', 100), named('ب', 50)])).toBe(150);
    expect(payoutsTotal([])).toBe(0);
  });

  it('builds the table columns', () => {
    const handler = vi.fn();
    const handlers = {
      approve: handler,
      pay: handler,
      reopen: handler,
      unpay: handler,
      receipt: handler,
    };
    expect(payoutTableColumns([PAYOUT], handlers).length).toBeGreaterThan(0);
  });
});

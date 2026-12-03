import type { PayoutView } from '@ab/money';
import { t } from '@ab/mobile-kit';
import { breakdownLines, monthLabel, payoutWhen } from './payout-text';

const draft: PayoutView = {
  id: 'p1',
  teacher: { id: 't-1', display_name_ar: 'معلمة' },
  month: '2026-10',
  lessons_count: 1,
  amount: 100,
  currency: 'EGP',
  status: 'draft',
  approved_at: null,
  paid_at: null,
  breakdown: {
    lines: [{ duration: 30, lessons: 1, rate: null, amount: 100 }],
    lesson_ids: [],
    statuses: [],
  },
};

test('a month reads from its first day, whatever day the API sends', () => {
  expect(monthLabel('2026-10-15')).toBe(monthLabel('2026-10'));
});

test('a missing rate shows a dash', () => {
  expect(breakdownLines(draft)[0]).toContain('—');
});

test('an approved month says when; a draft says nothing', () => {
  expect(payoutWhen(draft)).toBeNull();
  const approved = { ...draft, approved_at: '2026-11-01T10:00:00Z' };
  expect(payoutWhen(approved)).toBe(t.payouts.approvedAt.replace('{date}', '1 نوفمبر'));
});

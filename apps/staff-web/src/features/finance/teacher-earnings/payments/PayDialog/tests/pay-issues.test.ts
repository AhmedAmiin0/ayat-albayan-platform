import { expect, it } from 'vitest';
import { payIssues } from '@/features/finance/teacher-earnings/payments/PayDialog/pay-issues';

const values = { amount: '100', method: 'bank' as const, day: '2026-10-01', note: '', file: null };
const limits = { ceiling: 300, maxBytes: 1024 };

it('an amount within what is owed and no receipt: no issue', () => {
  expect(payIssues(values, limits)).toEqual([]);
  expect(payIssues({ ...values, amount: '٣٠٠' }, limits)).toEqual([]);
});

it('a blank, bad or too large amount goes under the amount', () => {
  expect(payIssues({ ...values, amount: ' ' }, limits)).toEqual([
    { path: 'amount', message: 'required' },
  ]);
  expect(payIssues({ ...values, amount: '0' }, limits)).toEqual([
    { path: 'amount', message: 'invalid' },
  ]);
  expect(payIssues({ ...values, amount: '300.01' }, limits)).toEqual([
    { path: 'amount', message: 'overpayment' },
  ]);
});

it('a refused receipt goes under the receipt, after the amount', () => {
  const file = new File(['x'], 'a.txt', { type: 'text/plain' });
  expect(payIssues({ ...values, amount: '', file }, limits)).toEqual([
    { path: 'amount', message: 'required' },
    { path: 'file', message: 'receipt_type' },
  ]);
});

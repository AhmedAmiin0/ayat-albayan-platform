import { expect, it } from 'vitest';
import { expenseForm } from '@/features/finance/expenses/expense-form';
import { expenseIssues } from '@/features/finance/expenses/ExpenseDialog/expense-issues';

const values = { ...expenseForm(null, '2026-10-05'), amount: '120', file: null };

it('an amount above 0 and no receipt: no issue', () => {
  expect(expenseIssues(values, 1024)).toEqual([]);
  expect(expenseIssues({ ...values, amount: '١٢٠' }, 1024)).toEqual([]);
});

it('a blank amount is required; a zero or badly written one is invalid', () => {
  expect(expenseIssues({ ...values, amount: ' ' }, 1024)).toEqual([
    { path: 'amount', message: 'required' },
  ]);
  expect(expenseIssues({ ...values, amount: '0' }, 1024)).toEqual([
    { path: 'amount', message: 'invalid' },
  ]);
  expect(expenseIssues({ ...values, amount: '1.234' }, 1024)).toEqual([
    { path: 'amount', message: 'invalid' },
  ]);
});

it('a refused receipt goes under the receipt, after the amount', () => {
  const file = new File(['x'], 'a.txt', { type: 'text/plain' });
  expect(expenseIssues({ ...values, amount: '', file }, 1024)).toEqual([
    { path: 'amount', message: 'required' },
    { path: 'file', message: 'receipt_type' },
  ]);
});

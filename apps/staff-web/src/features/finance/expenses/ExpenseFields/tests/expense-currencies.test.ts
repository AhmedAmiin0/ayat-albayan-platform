import { CURRENCY_ISOS } from '@ab/money';
import { describe, expect, it } from 'vitest';
import { EXPENSE_CURRENCIES } from '@/features/finance/expenses/ExpenseFields/expense-currencies';

describe('expense currencies', () => {
  it('starts with EGP and lists every site currency once', () => {
    expect(EXPENSE_CURRENCIES[0]).toBe('EGP');
    expect(new Set(EXPENSE_CURRENCIES).size).toBe(EXPENSE_CURRENCIES.length);
    expect(EXPENSE_CURRENCIES).toEqual(expect.arrayContaining([...CURRENCY_ISOS]));
  });
});

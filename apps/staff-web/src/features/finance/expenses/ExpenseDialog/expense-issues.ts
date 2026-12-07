import type { ApiIssue } from '@ab/core';
import { receiptIssues } from '@/features/finance/payments';
import { expenseAmountProblem } from '@/features/finance/expenses/expense-form';
import type { ExpenseValues } from './ExpenseDialog.types';

/** An amount the API would refuse, and a receipt the upload would refuse, by field. */
export function expenseIssues(values: ExpenseValues, maxBytes: number): ApiIssue[] {
  const why = expenseAmountProblem(values.amount);
  const amount = why === null ? [] : [{ path: 'amount', message: why }];
  return [...amount, ...receiptIssues(values.file, maxBytes)];
}

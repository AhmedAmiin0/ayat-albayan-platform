import type { ApiIssue } from '@ab/core';
import { amountProblem, parseAmount } from '@ab/money';
import { receiptIssues } from '@/features/finance/payments';
import type { PayLimits, PayValues } from './PayDialog.types';

/** An amount above what the sessions owe, and a receipt the upload would refuse, by field. */
export function payIssues(values: PayValues, limits: PayLimits): ApiIssue[] {
  const text = values.amount;
  const why = amountProblem({ amount: parseAmount(text), text, ceiling: limits.ceiling });
  const amount = why === null ? [] : [{ path: 'amount', message: why }];
  return [...amount, ...receiptIssues(values.file, limits.maxBytes)];
}

import { expect, it } from 'vitest';
import { reasonIssue } from '@/features/finance/payments/record/ConfirmDialog/confirm-reason';

it('refuses a blank or short reason when one is asked', () => {
  expect(reasonIssue('', true)).toEqual({ message: 'reason_required' });
  expect(reasonIssue(' أب ', true)).toEqual({ message: 'reason_required' });
});

it('takes three letters, and anything when no reason is asked', () => {
  expect(reasonIssue(' سبب ', true)).toBeUndefined();
  expect(reasonIssue('', false)).toBeUndefined();
});

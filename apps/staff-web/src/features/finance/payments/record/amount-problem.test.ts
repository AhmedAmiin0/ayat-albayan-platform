import { t } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import { amountProblem } from './amount-problem';

describe('amountProblem', () => {
  it('gives no error for a valid amount', () => {
    expect(amountProblem(true, '150')).toBeNull();
  });

  it('asks for an amount when the field is blank or only spaces', () => {
    expect(amountProblem(false, '')).toBe(t.common.required);
    expect(amountProblem(false, '   ')).toBe(t.common.required);
  });

  it('says the amount is invalid when something unreadable was typed', () => {
    expect(amountProblem(false, 'abc')).toBe(t.payments.mobile.amountInvalid);
  });
});

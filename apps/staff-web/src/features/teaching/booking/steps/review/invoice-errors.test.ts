import { ApiError } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import { isInvoiceError } from './invoice-errors';

const refusal = (code: string) => new ApiError(400, { code, message: code });

describe('booking refusals fixed on the invoice step (R-PAY-03)', () => {
  it.each([
    'invoice_required',
    'media_expired',
    'invoice_family',
    'invoice_family_missing',
    'invoice_family_twice',
  ])('%s goes back to the invoice step', (code) =>
    expect(isInvoiceError(refusal(code))).toBe(true),
  );

  it('a clash, a past date or no answer stays on the review', () => {
    expect(isInvoiceError(refusal('date_in_past'))).toBe(false);
    expect(isInvoiceError(new Error('offline'))).toBe(false);
  });
});

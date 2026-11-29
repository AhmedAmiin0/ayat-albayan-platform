import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { assertAgreedAmount } from '@/modules/finance/stripe/links/link-amount';

const quote = { afterDiscount: 290, currency: 'USD' };

function bodyOf(run: () => void): unknown {
  try {
    run();
  } catch (e) {
    expect(e).toBeInstanceOf(BadRequestException);
    return e instanceof BadRequestException ? e.getResponse() : null;
  }
  throw new Error('expected a 400');
}

describe('assertAgreedAmount', () => {
  it('accepts any amount above zero when no discount cap is set', () => {
    expect(() => assertAgreedAmount({ amount: 1, currency: 'USD' }, quote, null)).not.toThrow();
  });

  it('accepts an amount at the cap minimum', () => {
    expect(() => assertAgreedAmount({ amount: 261, currency: 'USD' }, quote, 10)).not.toThrow();
  });

  it('refuses a currency other than the quote one', () => {
    const body = bodyOf(() => assertAgreedAmount({ amount: 290, currency: 'EUR' }, quote, null));
    expect(body).toMatchObject({ code: 'currency_mismatch', currency: 'USD' });
  });

  it('refuses an amount below the cap minimum and names the minimum', () => {
    const body = bodyOf(() => assertAgreedAmount({ amount: 260, currency: 'USD' }, quote, 10));
    expect(body).toMatchObject({ code: 'discount_too_large', min: 261, currency: 'USD' });
  });
});
